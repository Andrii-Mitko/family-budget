import { Types } from "mongoose";
import { calculateBudget, type BudgetSummary } from "@/lib/budget";
import { connectDB } from "@/lib/db";
import { getTodayIso } from "@/lib/format";
import { getPeriodRange, type PeriodRange } from "@/lib/period";
import { BudgetItem } from "@/models/BudgetItem";
import { Expense } from "@/models/Expense";
import { IncomeEntry } from "@/models/IncomeEntry";

export type BudgetOverview = BudgetSummary & PeriodRange;

type BudgetItemType = "income" | "fixed";

export type PeriodEntries = {
  // Разові доходи періоду, включно з переносом залишку
  entryIncome: number;
  expenses: { date: string; amount: number }[];
};

// Спільне для поточного і закритих періодів, щоб розрахунок не розходився
export async function getPeriodEntries(
  familyId: Types.ObjectId,
  range: PeriodRange,
): Promise<PeriodEntries> {
  const date = { $gte: range.startDate, $lte: range.endDate };

  const [income, expenses] = await Promise.all([
    IncomeEntry.aggregate<{ total: number }>([
      { $match: { familyId, date } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ]),
    Expense.find({ familyId, date }).select("date amount").lean(),
  ]);

  return {
    entryIncome: income[0]?.total ?? 0,
    expenses: expenses.map(({ date: day, amount }) => ({ date: day, amount })),
  };
}

export async function getBudgetOverview(
  familyId: string,
): Promise<BudgetOverview> {
  await connectDB();

  const id = new Types.ObjectId(familyId);
  const today = getTodayIso();
  const range = getPeriodRange(today);

  const [totals, entries] = await Promise.all([
    BudgetItem.aggregate<{ _id: BudgetItemType; total: number }>([
      { $match: { familyId: id } },
      { $group: { _id: "$type", total: { $sum: "$amount" } } },
    ]),
    getPeriodEntries(id, range),
  ]);

  const totalOf = (type: BudgetItemType): number =>
    totals.find((item) => item._id === type)?.total ?? 0;

  return {
    ...calculateBudget({
      // Постійні доходи + разові доходи поточного періоду (з переносом)
      totalIncome: totalOf("income") + entries.entryIncome,
      totalFixed: totalOf("fixed"),
      ...range,
      today,
      expenses: entries.expenses,
    }),
    ...range,
  };
}
