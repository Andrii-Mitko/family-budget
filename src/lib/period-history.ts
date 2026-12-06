import { Types } from "mongoose";
import { calculateBudget } from "@/lib/budget";
import { getPeriodEntries } from "@/lib/data/budget";
import { connectDB } from "@/lib/db";
import { TIME_ZONE, getTodayIso } from "@/lib/format";
import { isDuplicateError } from "@/lib/mongo-errors";
import { getPeriodRange, type PeriodRange } from "@/lib/period";
import { BudgetItem } from "@/models/BudgetItem";
import { IncomeEntry } from "@/models/IncomeEntry";
import { PeriodSnapshot } from "@/models/PeriodSnapshot";

const MAX_PERIODS = 120;
const MS_IN_DAY = 86_400_000;

// Назва й автор зберігаються українською як запасний варіант;
// в інтерфейсі виводяться через t() за ознакою carryoverFrom
const CARRYOVER_AUTHOR = "system";
const CARRYOVER_AUTHOR_NAME = "Система";
const CARRYOVER_TITLE = {
  surplus: "Залишок з минулого місяця",
  deficit: "Перевитрата минулого місяця",
} as const;

// Зсув ISO-дати в UTC, щоб часові пояси не ламали межі періодів
function shiftIso(iso: string, days: number): string {
  return new Date(Date.parse(`${iso}T00:00:00Z`) + days * MS_IN_DAY)
    .toISOString()
    .slice(0, 10);
}

// Дата в часовому поясі застосунку, а не в UTC
const toIso = (date: Date): string =>
  new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(date);

const roundMoney = (value: number): number => Math.round(value * 100) / 100;

export async function closePastPeriods(familyId: string): Promise<void> {
  await connectDB();

  const id = new Types.ObjectId(familyId);

  const firstItem = await BudgetItem.findOne({ familyId: id })
    .sort({ createdAt: 1 })
    .select("createdAt")
    .lean();

  if (!firstItem?.createdAt) {
    return;
  }

  const earliest = toIso(firstItem.createdAt);
  const current = getPeriodRange(getTodayIso());

  // Закриті періоди від найновішого: від попереднього до того, де з’явилась перша стаття
  const periods: PeriodRange[] = [];
  let cursor = getPeriodRange(shiftIso(current.startDate, -1));

  while (cursor.endDate >= earliest && periods.length < MAX_PERIODS) {
    periods.push(cursor);
    cursor = getPeriodRange(shiftIso(cursor.startDate, -1));
  }

  const [latestClosed] = periods;

  if (!latestClosed) {
    return;
  }

  const missing = await saveSnapshots(id, periods);

  // Останній закритий період теж: для місяців, закритих до появи переносу
  const targets = missing.includes(latestClosed)
    ? missing
    : [...missing, latestClosed];

  await carryOverBalances(id, targets);
}

// Повертає періоди, для яких знімок створено зараз
async function saveSnapshots(
  id: Types.ObjectId,
  periods: PeriodRange[],
): Promise<PeriodRange[]> {
  const existing = await PeriodSnapshot.find({
    familyId: id,
    from: { $in: periods.map((period) => period.startDate) },
  })
    .select("from")
    .lean();

  const existingFrom = new Set(existing.map((snapshot) => snapshot.from));
  const missing = periods.filter(
    (period) => !existingFrom.has(period.startDate),
  );

  if (missing.length === 0) {
    return missing;
  }

  const items = await BudgetItem.find({ familyId: id }).lean();

  const operations = missing.map((period) => ({
    updateOne: {
      filter: { familyId: id, from: period.startDate },
      // $setOnInsert: уже збережені знімки ніколи не перезаписуються
      update: {
        $setOnInsert: {
          to: period.endDate,
          items: items
            .filter(
              (item) =>
                item.createdAt && toIso(item.createdAt) <= period.endDate,
            )
            .map((item) => ({
              budgetItemId: item._id,
              type: item.type,
              title: item.title,
              amount: item.amount,
            })),
        },
      },
      upsert: true,
    },
  }));

  try {
    await PeriodSnapshot.bulkWrite(operations, { ordered: false });
  } catch (error) {
    // Паралельний запит уже створив знімок, це не помилка
    if (!isDuplicateError(error)) {
      throw error;
    }
  }

  return missing;
}

// Залишок закритого періоду один раз переходить доходом (або перевитратою) у наступний
async function carryOverBalances(
  id: Types.ObjectId,
  targets: PeriodRange[],
): Promise<void> {
  const periodByStart = new Map(
    targets.map((period) => [period.startDate, period]),
  );

  // Від старих до нових: залишок місяця залежить від переносу з попереднього
  const snapshots = await PeriodSnapshot.find({
    familyId: id,
    from: { $in: [...periodByStart.keys()] },
    carriedOver: { $ne: true },
  })
    .sort({ from: 1 })
    .select("from items")
    .lean();

  // Послідовно: перенос попереднього періоду має бути в базі до розрахунку наступного
  for (const snapshot of snapshots) {
    const period = periodByStart.get(snapshot.from);

    if (!period) {
      continue;
    }

    const sumOf = (type: "income" | "fixed"): number =>
      snapshot.items
        .filter((item) => item.type === type)
        .reduce((sum, item) => sum + item.amount, 0);

    const entries = await getPeriodEntries(id, period);

    const { remaining } = calculateBudget({
      totalIncome: sumOf("income") + entries.entryIncome,
      totalFixed: sumOf("fixed"),
      ...period,
      today: period.endDate,
      expenses: entries.expenses,
    });

    const amount = roundMoney(remaining);

    if (amount !== 0) {
      try {
        await IncomeEntry.updateOne(
          { familyId: id, carryoverFrom: period.startDate },
          {
            $setOnInsert: {
              title:
                amount > 0 ? CARRYOVER_TITLE.surplus : CARRYOVER_TITLE.deficit,
              amount,
              date: shiftIso(period.endDate, 1),
              createdBy: CARRYOVER_AUTHOR,
              createdByName: CARRYOVER_AUTHOR_NAME,
              updatedBy: CARRYOVER_AUTHOR,
            },
          },
          { upsert: true },
        );
      } catch (error) {
        // Паралельний запит уже створив перенос
        if (!isDuplicateError(error)) {
          throw error;
        }
      }
    }

    // Позначка в знімку, а не наявність запису: видалений користувачем перенос не повернеться
    await PeriodSnapshot.updateOne(
      { _id: snapshot._id },
      { $set: { carriedOver: true } },
    );
  }
}
