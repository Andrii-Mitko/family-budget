import { Types } from "mongoose";
import { calculateBudget, type BudgetSummary } from "@/lib/budget";
import { connectDB } from "@/lib/db";
import { getTodayIso } from "@/lib/format";
import { getPeriodRange, type PeriodRange } from "@/lib/period";
import { BudgetItem } from "@/models/BudgetItem";
import { Expense } from "@/models/Expense";
import { IncomeEntry } from "@/models/IncomeEntry";

export type BudgetOverview = BudgetSummary & PeriodRange;

export async function getBudgetOverview(
  familyId: string,
): Promise<BudgetOverview> {
  await connectDB();

  const id = new Types.ObjectId(familyId);
  const today = getTodayIso();

  const range = getPeriodRange(today);

  const [totals, monthIncome, expenses] = await Promise.all([
    BudgetItem.aggregate<{ _id: "income" | "fixed"; total: number }>([
      { $match: { familyId: id } },
      { $group: { _id: "$type", total: { $sum: "$amount" } } },
    ]),
    IncomeEntry.aggregate<{ total: number }>([
      {
        $match: {
          familyId: id,
          date: { $gte: range.startDate, $lte: range.endDate },
        },
      },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]),
    Expense.find({
      familyId: id,
      date: { $gte: range.startDate, $lte: range.endDate },
    })
      .select("date amount")
      .lean(),
  ]);

  const totalOf = (type: "income" | "fixed"): number =>
    totals.find((item) => item._id === type)?.total ?? 0;

  return {
    ...calculateBudget({
      // Постійні доходи + разові доходи поточного періоду
      totalIncome: totalOf("income") + (monthIncome[0]?.total ?? 0),
      totalFixed: totalOf("fixed"),
      ...range,
      today,
      expenses: expenses.map(({ date, amount }) => ({ date, amount })),
    }),
    ...range,
  };
}
