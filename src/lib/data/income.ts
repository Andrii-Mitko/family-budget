import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { getTodayIso } from "@/lib/format";
import { canManageSettings } from "@/lib/permissions";
import { getPeriodRange } from "@/lib/period";
import type { CurrentUser } from "@/lib/session";
import { BudgetItem } from "@/models/BudgetItem";
import { IncomeEntry } from "@/models/IncomeEntry";

export type IncomeEntryRow = {
  id: string;
  title: string;
  amount: number;
  date: string;
  authorName: string;
  canDelete: boolean;
};

export type IncomeOverview = {
  entries: IncomeEntryRow[];
  total: number;
  // Назви з усіх разових і постійних доходів
  suggestions: string[];
};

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
    IncomeEntry.distinct("title", { familyId }),
    BudgetItem.distinct("title", { familyId, type: "income" }),
  ]);

  const suggestions = [...new Set([...entryTitles, ...fixedTitles])].sort(
    (a, b) => a.localeCompare(b, "uk"),
  );

  return {
    entries: entries.map((entry) => ({
      id: entry._id.toString(),
      title: entry.title,
      amount: entry.amount,
      date: entry.date,
      authorName: entry.createdByName,
      canDelete: isAdmin || entry.createdBy === user.userId,
    })),
    total: entries.reduce((sum, entry) => sum + entry.amount, 0),
    suggestions,
  };
}
