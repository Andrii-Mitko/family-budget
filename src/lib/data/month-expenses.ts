import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { getEditDenial } from "@/lib/edit-window";
import { OTHER_COLOR, getSectionColors } from "@/lib/group-colors";
import { TIME_ZONE, getTodayIso } from "@/lib/format";
import { getMonthRange } from "@/lib/period";
import type { CurrentUser } from "@/lib/session";
import {
  getCategoryUses,
  type ExpenseListItem,
  type PickerGroup,
} from "@/lib/data/expenses";
import { Category } from "@/models/Category";
import { CategoryGroup } from "@/models/CategoryGroup";
import { Expense, type ExpenseDocument } from "@/models/Expense";

// Той самий тип, що й на /expenses, плюс дані для іконки
export type MonthExpenseItem = ExpenseListItem & {
  groupId: string | null;
  icon: string | null;
};

export type MonthDay = {
  date: string;
  label: string;
  total: number;
  expenses: MonthExpenseItem[];
};

export type MonthExpensesData = {
  monthLabel: string;
  monthTotal: number;
  count: number;
  days: MonthDay[];
  groups: PickerGroup[];
  // Частота категорій для підпису під плитками у вікні редагування
  categoryUses: Record<string, number>;
};

type MonthExpensesOptions = {
  // Тег для Intl: uk-UA або en-US
  locale: string;
  // Назва для витрат, категорію яких видалено
  uncategorizedLabel: string;
  // YYYY-MM, вже перевірений parseMonthParam
  month: string;
};

type ExpenseRow = ExpenseDocument & { _id: Types.ObjectId; createdAt: Date };

export async function getMonthExpensesData(
  user: CurrentUser,
  { locale, uncategorizedLabel, month }: MonthExpensesOptions,
): Promise<MonthExpensesData> {
  await connectDB();

  const timeFormatter = new Intl.DateTimeFormat(locale, {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: TIME_ZONE,
  });

  // Дата вже "календарна" (YYYY-MM-DD), тому форматуємо в UTC, щоб не зсунути день
  const dayFormatter = new Intl.DateTimeFormat(locale, {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });

  const monthFormatter = new Intl.DateTimeFormat(locale, {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

  const familyId = new Types.ObjectId(user.familyId);
  const today = getTodayIso();
  const { startDate, endDate } = getMonthRange(month);

  const [allGroups, categories, rows, categoryUses] = await Promise.all([
    CategoryGroup.find({ familyId })
      .collation({ locale: "uk" })
      .sort({ name: 1 })
      .lean(),
    Category.find({ familyId })
      .collation({ locale: "uk" })
      .sort({ name: 1 })
      .lean(),
    Expense.find({ familyId, date: { $gte: startDate, $lte: endDate } })
      .sort({ date: -1, createdAt: -1 })
      .lean<ExpenseRow[]>(),
    getCategoryUses(familyId, today),
  ]);

  // У вікні редагування показуємо лише видимі групи
  const visibleGroups = allGroups.filter((group) => !group.isHidden);

  const names = new Map(
    categories.map((category) => [category._id.toString(), category.name]),
  );

  // Іконка й колір беруться з групи, тому потрібні й приховані групи
  const groupById = new Map(
    allGroups.map((group) => [group._id.toString(), group]),
  );

  const groupByCategory = new Map(
    categories.map((category) => [
      category._id.toString(),
      groupById.get(category.groupId.toString()),
    ]),
  );

  // Рядки вже відсортовані, тому Map зберігає порядок днів (нові зверху)
  const daysMap = new Map<string, MonthDay>();

  for (const row of rows) {
    let day = daysMap.get(row.date);

    if (!day) {
      day = {
        date: row.date,
        label: dayFormatter.format(new Date(`${row.date}T12:00:00Z`)),
        total: 0,
        expenses: [],
      };
      daysMap.set(row.date, day);
    }

    // Ті самі правила, що й на сервері: закритий місяць лише для перегляду
    const canManage = !getEditDenial(
      user,
      row.date,
      today,
      String(row.createdBy),
    );
    const group = groupByCategory.get(row.categoryId.toString());

    day.total += row.amount;
    day.expenses.push({
      id: row._id.toString(),
      categoryId: row.categoryId.toString(),
      categoryName: names.get(row.categoryId.toString()) ?? uncategorizedLabel,
      amount: row.amount,
      date: row.date,
      comment: row.comment ?? null,
      authorName: row.createdByName,
      time: timeFormatter.format(row.createdAt),
      canDelete: canManage,
      canEdit: canManage,
      groupId: group?._id.toString() ?? null,
      icon: group?.icon ?? null,
    });
  }

  const colors = getSectionColors(
    allGroups.map((group) => ({
      id: group._id.toString(),
      isHidden: group.isHidden,
    })),
  );

  return {
    monthLabel: monthFormatter.format(new Date(`${month}-01T12:00:00Z`)),
    monthTotal: rows.reduce((sum, row) => sum + row.amount, 0),
    count: rows.length,
    days: [...daysMap.values()],
    groups: visibleGroups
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
  };
}
