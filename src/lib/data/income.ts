import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { getTodayIso } from "@/lib/format";
import { canManageSettings } from "@/lib/permissions";
import { getPeriodRange } from "@/lib/period";
import type { CurrentUser } from "@/lib/session";
import { BudgetItem } from "@/models/BudgetItem";
import { IncomeEntry } from "@/models/IncomeEntry";

export type CarryoverKind = "surplus" | "deficit";

export type IncomeEntryRow = {
  id: string;
  title: string;
  amount: number;
  date: string;
  authorName: string;
  canDelete: boolean;
  // Перенос з минулого місяця; null для звичайного доходу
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

export async function getIncomeOverview(
  user: CurrentUser,
): Promise<IncomeOverview> {
  await connectDB();

  const familyId = new Types.ObjectId(user.familyId);
  const { startDate, endDate } = getPeriodRange(getTodayIso());
  const isAdmin = canManageSettings(user.role);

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

  const rows: IncomeEntryRow[] = entries.map((entry) => ({
    id: entry._id.toString(),
    title: entry.title,
    amount: entry.amount,
    date: entry.date,
    authorName: entry.createdByName,
    canDelete: isAdmin || entry.createdBy === user.userId,
    carryover: entry.carryoverFrom
      ? entry.amount >= 0
        ? "surplus"
        : "deficit"
      : null,
  }));

  const newIncome = rows.filter(isNewIncome);

  return {
    entries: rows,
    total: newIncome.reduce((sum, entry) => sum + entry.amount, 0),
    count: newIncome.length,
    suggestions,
  };
}
