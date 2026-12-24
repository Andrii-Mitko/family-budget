import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { TIME_ZONE, getTodayIso } from "@/lib/format";
import { OTHER_COLOR, getSectionColors } from "@/lib/group-colors";
import { shiftDays } from "@/lib/period";
import { canManageSettings } from "@/lib/permissions";
import type { CurrentUser } from "@/lib/session";
import { Category } from "@/models/Category";
import { CategoryGroup } from "@/models/CategoryGroup";
import { Expense, type ExpenseDocument } from "@/models/Expense";

export type PickerGroup = {
  id: string;
  name: string;
  icon: string | null;
  // Сталий колір розділу, той самий, що в статистиці (lib/group-colors)
  color: string;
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
  // Скільки витрат у кожній категорії за останні USAGE_DAYS днів (лише ненульові)
  categoryUses: Record<string, number>;
  expenses: ExpenseListItem[];
  dayTotal: number;
};

// За який час рахуємо, які категорії найчастіші
const USAGE_DAYS = 60;

type ExpensesPageOptions = {
  // Тег для Intl: uk-UA або en-US
  locale: string;
  // Назва для витрат, категорію яких видалено
  uncategorizedLabel: string;
};

type ExpenseRow = ExpenseDocument & { _id: Types.ObjectId; createdAt: Date };

type UsageRow = { _id: Types.ObjectId; count: number };

// Скільки витрат у кожній категорії за останні USAGE_DAYS днів (лише ненульові):
// з цього беруться найчастіші категорії під плитками розділів
export async function getCategoryUses(
  familyId: Types.ObjectId,
  today: string,
): Promise<Record<string, number>> {
  const usage = await Expense.aggregate<UsageRow>([
    {
      $match: {
        familyId,
        date: { $gte: shiftDays(today, -USAGE_DAYS), $lte: today },
      },
    },
    { $group: { _id: "$categoryId", count: { $sum: 1 } } },
  ]);

  return Object.fromEntries(
    usage.map((row) => [row._id.toString(), row.count]),
  );
}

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
  const today = getTodayIso();

  const [groups, categories, rows, categoryUses] = await Promise.all([
    CategoryGroup.find({ familyId, isHidden: false })
      .collation({ locale: "uk" })
      .sort({ name: 1 })
      .lean(),
    Category.find({ familyId })
      .collation({ locale: "uk" })
      .sort({ name: 1 })
      .lean(),
    Expense.find({ familyId, date: today })
      .sort({ createdAt: -1 })
      .lean<ExpenseRow[]>(),
    getCategoryUses(familyId, today),
  ]);

  // Приховані категорії лишаємо лише для назв у списку витрат
  const names = new Map(
    categories.map((category) => [category._id.toString(), category.name]),
  );
  const isAdmin = canManageSettings(user.role);

  // Тут лише видимі розділи — саме за ними рахуються кольори
  const colors = getSectionColors(
    groups.map((group) => ({ id: group._id.toString() })),
  );

  return {
    groups: groups
      .map((group) => ({
        id: group._id.toString(),
        name: group.name,
        icon: group.icon ?? null,
        color: colors[group._id.toString()] ?? OTHER_COLOR,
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
    categoryUses,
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
