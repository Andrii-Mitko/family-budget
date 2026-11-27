import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { TIME_ZONE, getTodayIso } from "@/lib/format";
import type { CurrentUser } from "@/lib/session";
import { Category } from "@/models/Category";
import { Expense, type ExpenseDocument } from "@/models/Expense";
import { getPeriodRange } from "@/lib/period";

export type MonthExpenseItem = {
  id: string;
  time: string;
  amount: number;
  categoryName: string;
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
};

type MonthExpensesOptions = {
  // Тег для Intl: uk-UA або en-US
  locale: string;
  // Назва для витрат, категорію яких видалено
  uncategorizedLabel: string;
};

type ExpenseRow = ExpenseDocument & { _id: Types.ObjectId; createdAt: Date };

export async function getMonthExpensesData(
  user: CurrentUser,
  { locale, uncategorizedLabel }: MonthExpensesOptions,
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
  const monthPrefix = today.slice(0, 7);
  const { startDate, endDate } = getPeriodRange(today);

  const [categories, rows] = await Promise.all([
    Category.find({ familyId }).select("name").lean(),
    Expense.find({ familyId, date: { $gte: startDate, $lte: endDate } })
      .sort({ date: -1, createdAt: -1 })
      .lean<ExpenseRow[]>(),
  ]);

  const names = new Map(
    categories.map((category) => [category._id.toString(), category.name]),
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

    day.total += row.amount;
    day.expenses.push({
      id: row._id.toString(),
      time: timeFormatter.format(row.createdAt),
      amount: row.amount,
      categoryName: names.get(row.categoryId.toString()) ?? uncategorizedLabel,
    });
  }

  return {
    monthLabel: monthFormatter.format(new Date(`${monthPrefix}-01T12:00:00Z`)),
    monthTotal: rows.reduce((sum, row) => sum + row.amount, 0),
    count: rows.length,
    days: [...daysMap.values()],
  };
}
