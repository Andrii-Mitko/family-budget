import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { getTodayIso } from "@/lib/format";
import { getPeriodRange, type PeriodRange } from "@/lib/period";
import { BudgetItem } from "@/models/BudgetItem";
import { Family } from "@/models/Family";
import { PeriodSnapshot } from "@/models/PeriodSnapshot";

const MAX_PERIODS = 120;
const MS_IN_DAY = 86_400_000;

// Зсув ISO-дати в UTC, щоб часові пояси не ламали межі періодів
function shiftIso(iso: string, days: number): string {
  return new Date(Date.parse(`${iso}T00:00:00Z`) + days * MS_IN_DAY)
    .toISOString()
    .slice(0, 10);
}

const toIso = (date: Date): string => date.toISOString().slice(0, 10);

export async function closePastPeriods(familyId: string): Promise<void> {
  await connectDB();

  const id = new Types.ObjectId(familyId);

  const [family, firstItem] = await Promise.all([
    Family.findById(id).select("periodStartDay").lean(),
    BudgetItem.findOne({ familyId: id })
      .sort({ createdAt: 1 })
      .select("createdAt")
      .lean(),
  ]);

  if (!firstItem?.createdAt) {
    return;
  }

  const startDay = family?.periodStartDay ?? 1;
  const earliest = toIso(firstItem.createdAt);
  const current = getPeriodRange(getTodayIso(), startDay);

  // Закриті періоди: від попереднього до того, де з’явилась перша стаття
  const periods: PeriodRange[] = [];
  let cursor = getPeriodRange(shiftIso(current.startDate, -1), startDay);

  while (cursor.endDate >= earliest && periods.length < MAX_PERIODS) {
    periods.push(cursor);
    cursor = getPeriodRange(shiftIso(cursor.startDate, -1), startDay);
  }

  if (periods.length === 0) {
    return;
  }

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
    return;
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
    const isDuplicate =
      error instanceof Error && "code" in error && error.code === 11000;

    if (!isDuplicate) {
      throw error;
    }
  }
}
