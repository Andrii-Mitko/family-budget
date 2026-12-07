import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { TIME_ZONE, getTodayIso } from "@/lib/format";
import { canManageSettings } from "@/lib/permissions";
import type { CurrentUser } from "@/lib/session";
import { Category } from "@/models/Category";
import { CategoryGroup } from "@/models/CategoryGroup";
import { Expense, type ExpenseDocument } from "@/models/Expense";

export type PickerGroup = {
  id: string;
  name: string;
  icon: string | null;
  categories: { id: string; name: string }[];
};

export type ExpenseListItem = {
  id: string;
  categoryId: string;
  categoryName: string;
  amount: number;
  date: string;
  // null: коментаря немає
  comment: string | null;
  authorName: string;
  time: string;
  canDelete: boolean;
  canEdit: boolean;
};

export type ExpensesPageData = {
  groups: PickerGroup[];
  expenses: ExpenseListItem[];
  dayTotal: number;
};

type ExpensesPageOptions = {
  // Тег для Intl: uk-UA або en-US
  locale: string;
  // Назва для витрат, категорію яких видалено
  uncategorizedLabel: string;
};

type ExpenseRow = ExpenseDocument & { _id: Types.ObjectId; createdAt: Date };

export async function getExpensesPageData(
  user: CurrentUser,
  { locale, uncategorizedLabel }: ExpensesPageOptions,
): Promise<ExpensesPageData> {
  await connectDB();

  const timeFormatter = new Intl.DateTimeFormat(locale, {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: TIME_ZONE,
  });

  const familyId = new Types.ObjectId(user.familyId);

  const [groups, categories, rows] = await Promise.all([
    CategoryGroup.find({ familyId, isHidden: false })
      .collation({ locale: "uk" })
      .sort({ name: 1 })
      .lean(),
    Category.find({ familyId })
      .collation({ locale: "uk" })
      .sort({ name: 1 })
      .lean(),
    Expense.find({ familyId, date: getTodayIso() })
      .sort({ createdAt: -1 })
      .lean<ExpenseRow[]>(),
  ]);

  // Приховані категорії лишаємо лише для назв у списку витрат
  const names = new Map(
    categories.map((category) => [category._id.toString(), category.name]),
  );
  const isAdmin = canManageSettings(user.role);

  return {
    groups: groups
      .map((group) => ({
        id: group._id.toString(),
        name: group.name,
        icon: group.icon ?? null,
        categories: categories
          .filter(
            (category) =>
              !category.isHidden &&
              category.groupId.toString() === group._id.toString(),
          )
          .map((category) => ({
            id: category._id.toString(),
            name: category.name,
          })),
      }))
      .filter((group) => group.categories.length > 0),
    expenses: rows.map((row) => {
      const canManage =
        isAdmin || String(row.createdBy) === String(user.userId);

      return {
        id: row._id.toString(),
        categoryId: row.categoryId.toString(),
        categoryName:
          names.get(row.categoryId.toString()) ?? uncategorizedLabel,
        amount: row.amount,
        date: row.date,
        comment: row.comment ?? null,
        authorName: row.createdByName,
        time: timeFormatter.format(row.createdAt),
        canDelete: canManage,
        canEdit: canManage,
      };
    }),
    dayTotal: rows.reduce((sum, row) => sum + row.amount, 0),
  };
}
