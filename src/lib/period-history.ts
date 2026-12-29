import { Types, type ClientSession } from "mongoose";
import { calculateBudget } from "@/lib/budget";
import { getCarryoverTitle } from "@/lib/carryover";
import { getPeriodEntries } from "@/lib/data/budget";
import { connectDB } from "@/lib/db";
import { isPreviousPeriodDate } from "@/lib/edit-window";
import { withFamilyLock } from "@/lib/family-lock";
import { TIME_ZONE, getTodayIso } from "@/lib/format";
import {
  getPeriodRange,
  getPreviousPeriod,
  shiftDays,
  shiftMonth,
  toMonthKey,
  type PeriodRange,
} from "@/lib/period";
import { BudgetItem, type BudgetItemDocument } from "@/models/BudgetItem";
import { IncomeEntry } from "@/models/IncomeEntry";
import { PeriodSnapshot, type SnapshotItem } from "@/models/PeriodSnapshot";

// Глибше в минуле не закриваємо, навіть якщо в базі трапиться помилкова дата
const MAX_PERIODS = 120;

// Автор зберігається українською; в інтерфейсі — "Автоматично" мовою користувача
const CARRYOVER_AUTHOR = "system";
const CARRYOVER_AUTHOR_NAME = "Система";

type SavedItem = Pick<
  BudgetItemDocument,
  "type" | "title" | "amount" | "createdAt"
> & { _id: Types.ObjectId };

// Дата в часовому поясі застосунку, а не в UTC
const toIso = (date: Date): string =>
  new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(date);

const roundMoney = (value: number): number => Math.round(value * 100) / 100;

// Залишок закритого періоду: постійні статті зі знімка + разові доходи й витрати
async function computeRemaining(
  id: Types.ObjectId,
  period: PeriodRange,
  items: Pick<SnapshotItem, "type" | "amount">[],
  session: ClientSession,
): Promise<number> {
  const sumOf = (type: SnapshotItem["type"]): number =>
    items
      .filter((item) => item.type === type)
      .reduce((sum, item) => sum + item.amount, 0);

  const entries = await getPeriodEntries(id, period, session);

  const { remaining } = calculateBudget({
    totalIncome: sumOf("income") + entries.entryIncome,
    totalFixed: sumOf("fixed"),
    ...period,
    today: period.endDate,
    expenses: entries.expenses,
  });

  return roundMoney(remaining);
}

// З якого дня місяці ще не закрито; null — рахувати ще нічого
async function getOpenSince(
  id: Types.ObjectId,
  session: ClientSession | null = null,
): Promise<string | null> {
  // Місяці закриваються лише по черзі, тож усе до останнього перенесеного вже готове
  const lastClosed = await PeriodSnapshot.findOne({
    familyId: id,
    carriedOver: true,
  })
    .sort({ from: -1 })
    .select("to")
    .session(session)
    .lean();

  if (lastClosed) {
    return shiftDays(lastClosed.to, 1);
  }

  const firstItem = await BudgetItem.findOne({ familyId: id })
    .sort({ createdAt: 1 })
    .select("createdAt")
    .session(session)
    .lean();

  // Сім'я може вести лише разові доходи. Самих витрат для початку мало:
  // без доходів вийшла б перевитрата на всю їхню суму
  const firstIncome = await IncomeEntry.findOne({
    familyId: id,
    carryoverFrom: { $exists: false },
  })
    .sort({ date: 1 })
    .select("date")
    .session(session)
    .lean();

  const [earliest] = [
    firstItem?.createdAt && toIso(firstItem.createdAt),
    firstIncome?.date,
  ]
    .filter((date) => date !== undefined)
    .sort();

  return earliest ?? null;
}

// Закриті місяці від найстарішого до минулого
function getClosedPeriods(since: string, today: string): PeriodRange[] {
  const { startDate: currentStart } = getPeriodRange(today);
  const oldest = `${shiftMonth(toMonthKey(today), -MAX_PERIODS)}-01`;

  const periods: PeriodRange[] = [];
  let period = getPeriodRange(since > oldest ? since : oldest);

  while (period.endDate < currentStart) {
    periods.push(period);
    period = getPeriodRange(shiftDays(period.endDate, 1));
  }

  return periods;
}

// Знімок статей і перенос залишку в наступний місяць
async function closePeriod(
  id: Types.ObjectId,
  period: PeriodRange,
  items: SavedItem[],
  session: ClientSession,
): Promise<void> {
  const snapshot = await PeriodSnapshot.findOneAndUpdate(
    { familyId: id, from: period.startDate },
    {
      // $setOnInsert: уже збережений знімок ніколи не перезаписується
      $setOnInsert: {
        to: period.endDate,
        items: items
          .filter(
            (item) => item.createdAt && toIso(item.createdAt) <= period.endDate,
          )
          .map((item) => ({
            budgetItemId: item._id,
            type: item.type,
            title: item.title,
            amount: item.amount,
          })),
      },
      // Позначка в знімку, а не наявність запису: видалений користувачем перенос не повернеться
      $set: { carriedOver: true },
    },
    { upsert: true, returnDocument: "after", session },
  ).lean();

  const amount = await computeRemaining(
    id,
    period,
    snapshot?.items ?? [],
    session,
  );

  // Нуль теж записуємо: інакше після правки минулого місяця
  // його не відрізнити від видаленого
  await IncomeEntry.updateOne(
    { familyId: id, carryoverFrom: period.startDate },
    {
      $set: {
        title: getCarryoverTitle(period.startDate, amount),
        amount,
        updatedBy: CARRYOVER_AUTHOR,
      },
      $setOnInsert: {
        date: shiftDays(period.endDate, 1),
        createdBy: CARRYOVER_AUTHOR,
        createdByName: CARRYOVER_AUTHOR_NAME,
      },
    },
    { upsert: true, session },
  );
}

// Закриває всі минулі місяці, скільки б запитів не прийшло разом
export async function closePastPeriods(familyId: string): Promise<void> {
  await connectDB();

  const id = new Types.ObjectId(familyId);
  const today = getTodayIso();

  // Майже завжди закривати нічого: тоді обходимось без транзакції
  const openSince = await getOpenSince(id);

  if (!openSince || getClosedPeriods(openSince, today).length === 0) {
    return;
  }

  await withFamilyLock(id, async (session) => {
    // Поки чекали своєї черги, місяці міг закрити інший запит
    const since = await getOpenSince(id, session);
    const periods = since ? getClosedPeriods(since, today) : [];

    if (periods.length === 0) {
      return;
    }

    const items = await BudgetItem.find({ familyId: id })
      .session(session)
      .lean();

    // Від старих до нових: залишок місяця залежить від переносу з попереднього
    for (const period of periods) {
      await closePeriod(id, period, items, session);
    }
  });
}

// Після правок у закритому періоді оновлює вже створений перенос у наступний
export async function recalculateCarryover(
  familyId: string,
  period: PeriodRange,
): Promise<void> {
  const id = new Types.ObjectId(familyId);

  await withFamilyLock(id, async (session) => {
    const snapshot = await PeriodSnapshot.findOne({
      familyId: id,
      from: period.startDate,
      carriedOver: true,
    })
      .select("items")
      .session(session)
      .lean();

    // Місяць ще не закрито: перенос порахується під час закриття вже з новими даними
    if (!snapshot) {
      return;
    }

    const amount = await computeRemaining(id, period, snapshot.items, session);

    // Без upsert: якщо користувач сам видалив перенос, не повертаємо його
    await IncomeEntry.updateOne(
      { familyId: id, carryoverFrom: period.startDate },
      {
        $set: {
          title: getCarryoverTitle(period.startDate, amount),
          amount,
          updatedBy: CARRYOVER_AUTHOR,
        },
      },
      { session },
    );
  });
}

// Для дій: якщо зачеплено попередній місяць, перераховуємо перенос у поточний
export async function syncPreviousCarryover(
  familyId: string,
  dates: string[],
  today: string,
): Promise<void> {
  if (dates.some((date) => isPreviousPeriodDate(date, today))) {
    await recalculateCarryover(familyId, getPreviousPeriod(today));
  }
}
