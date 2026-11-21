import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { TIME_ZONE } from "@/lib/format";
import { canManageSettings } from "@/lib/permissions";
import type { CurrentUser } from "@/lib/session";
import { Category } from "@/models/Category";
import { Expense, type ExpenseDocument } from "@/models/Expense";
import { Period } from "@/models/Period";

export type ExpenseListItem = {
  id: string;
  categoryName: string;
  amount: number;
  authorName: string;
  time: string;
  canDelete: boolean;
};

export type ExpensesPageData = {
  period: { startDate: string; endDate: string } | null;
  categories: { id: string; name: string }[];
  expenses: ExpenseListItem[];
  dayTotal: number;
};

type ExpenseRow = ExpenseDocument & { _id: Types.ObjectId; createdAt: Date };

const timeFormatter = new Intl.DateTimeFormat("uk-UA", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: TIME_ZONE,
});

export async function getExpensesPageData(
  user: CurrentUser,
  date: string,
): Promise<ExpensesPageData> {
  await connectDB();

  const familyId = new Types.ObjectId(user.familyId);

  const [period, categories] = await Promise.all([
    Period.findOne({ familyId, isActive: true }).lean(),
    // Приховані категорії потрібні лише для назв у списку
    Category.find({ familyId }).sort({ name: 1 }).lean(),
  ]);

  const rows = period
    ? await Expense.find({ familyId, periodId: period._id, date })
        .sort({ createdAt: -1 })
        .lean<ExpenseRow[]>()
    : [];

  const names = new Map(
    categories.map((category) => [category._id.toString(), category.name]),
  );
  const isAdmin = canManageSettings(user.role);

  return {
    period: period
      ? { startDate: period.startDate, endDate: period.endDate }
      : null,
    categories: categories
      .filter((category) => !category.isHidden)
      .map((category) => ({
        id: category._id.toString(),
        name: category.name,
      })),
    expenses: rows.map((row) => ({
      id: row._id.toString(),
      categoryName: names.get(row.categoryId.toString()) ?? "Без категорії",
      amount: row.amount,
      authorName: row.createdByName,
      time: timeFormatter.format(row.createdAt),
      // Видаляти може автор або керуючий
      canDelete: isAdmin || row.createdBy === user.userId,
    })),
    dayTotal: rows.reduce((sum, row) => sum + row.amount, 0),
  };
}
