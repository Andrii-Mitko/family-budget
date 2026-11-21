import { Types } from "mongoose";
import { calculateBudget, type BudgetSummary } from "@/lib/budget";
import { connectDB } from "@/lib/db";
import { getTodayIso } from "@/lib/format";
import { BudgetItem } from "@/models/BudgetItem";
import { Expense } from "@/models/Expense";
import { Period } from "@/models/Period";

// null, якщо період ще не налаштовано
export async function getBudgetOverview(
  familyId: string,
): Promise<BudgetSummary | null> {
  await connectDB();

  const familyObjectId = new Types.ObjectId(familyId);
  const period = await Period.findOne({
    familyId: familyObjectId,
    isActive: true,
  }).lean();

  if (!period) {
    return null;
  }

  const [totals, expenses] = await Promise.all([
    BudgetItem.aggregate<{ _id: "income" | "fixed"; total: number }>([
      { $match: { familyId: familyObjectId, periodId: period._id } },
      { $group: { _id: "$type", total: { $sum: "$amount" } } },
    ]),
    Expense.find({ familyId: familyObjectId, periodId: period._id })
      .select("date amount")
      .lean(),
  ]);

  const totalOf = (type: "income" | "fixed"): number =>
    totals.find((item) => item._id === type)?.total ?? 0;

  return calculateBudget({
    totalIncome: totalOf("income"),
    totalFixed: totalOf("fixed"),
    startDate: period.startDate,
    endDate: period.endDate,
    today: getTodayIso(),
    expenses: expenses.map(({ date, amount }) => ({ date, amount })),
  });
}
