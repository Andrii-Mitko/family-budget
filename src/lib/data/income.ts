import { Types } from "mongoose";
import { defaultLocale, type Locale } from "@/i18n/config";
import { getCarryoverTitle } from "@/lib/carryover";
import { connectDB } from "@/lib/db";
import { getTodayIso } from "@/lib/format";
import { getEditDenial } from "@/lib/edit-window";
import { getMonthRange, getPeriodRange } from "@/lib/period";
import { closePastPeriods } from "@/lib/period-history";
import type { CurrentUser } from "@/lib/session";
import { BudgetItem } from "@/models/BudgetItem";
import { IncomeEntry } from "@/models/IncomeEntry";

export type CarryoverKind = "surplus" | "deficit";

export type IncomeEntryRow = {
  id: string;
  title: string;
  amount: number;
  date: string;
  comment: string | null;
  authorName: string;
  canDelete: boolean;
  // Перенос не редагується: суму рахує система
  canEdit: boolean;
  carryover: CarryoverKind | null;
};

export type IncomeOverview = {
  entries: IncomeEntryRow[];
  // Лише нові гроші, без переносу залишку
  total: number;
  count: number;
  // Назви з усіх разових і постійних доходів
  suggestions: string[];
};

// Перенос не є новими грошима, тому не входить у підсумки
export const isNewIncome = (entry: IncomeEntryRow): boolean =>
  entry.carryover === null;

type IncomeOptions = {
  // YYYY-MM для сторінки "Минулий місяць"; без нього — поточний
  month?: string;
  // Мова назви переносу
  locale?: Locale;
};

export async function getIncomeOverview(
  user: CurrentUser,
  { month, locale = defaultLocale }: IncomeOptions = {},
): Promise<IncomeOverview> {
  await connectDB();

  // Першого числа залишок має з'явитись, навіть якщо головну ще не відкривали
  await closePastPeriods(user.familyId);

  const familyId = new Types.ObjectId(user.familyId);
  const today = getTodayIso();
  const { startDate, endDate } = month
    ? getMonthRange(month)
    : getPeriodRange(today);

  const [entries, entryTitles, fixedTitles] = await Promise.all([
    IncomeEntry.find({ familyId, date: { $gte: startDate, $lte: endDate } })
      .sort({ date: -1, createdAt: -1 })
      .lean(),
    // Системні назви переносу не потрібні в підказках
    IncomeEntry.distinct("title", {
      familyId,
      carryoverFrom: { $exists: false },
    }),
    BudgetItem.distinct("title", { familyId, type: "income" }),
  ]);

  const suggestions = [...new Set([...entryTitles, ...fixedTitles])].sort(
    (a, b) => a.localeCompare(b, "uk"),
  );

  const rows: IncomeEntryRow[] = entries.map((entry) => {
    // Ті самі правила, що й на сервері: минулий місяць змінює лише глава
    const canManage = !getEditDenial(
      user,
      entry.date,
      today,
      String(entry.createdBy),
    );

    return {
      id: entry._id.toString(),
      title: entry.carryoverFrom
        ? getCarryoverTitle(entry.carryoverFrom, entry.amount, locale)
        : entry.title,
      amount: entry.amount,
      date: entry.date,
      comment: entry.comment ?? null,
      authorName: entry.createdByName,
      canDelete: canManage,
      canEdit: canManage && !entry.carryoverFrom,
      carryover: entry.carryoverFrom
        ? entry.amount >= 0
          ? "surplus"
          : "deficit"
        : null,
    };
  });

  const newIncome = rows.filter(isNewIncome);

  return {
    // Нульовий перенос потрібен лише для перерахунку, показувати в ньому нічого
    entries: rows.filter((row) => isNewIncome(row) || row.amount !== 0),
    total: newIncome.reduce((sum, entry) => sum + entry.amount, 0),
    count: newIncome.length,
    suggestions,
  };
}
