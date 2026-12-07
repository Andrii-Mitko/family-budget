import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { canManageAdmins, canManageSettings } from "@/lib/permissions";
import type { CurrentUser } from "@/lib/session";
import { BudgetItem } from "@/models/BudgetItem";
import { Category } from "@/models/Category";
import { CategoryGroup } from "@/models/CategoryGroup";
import { Expense } from "@/models/Expense";
import { PeriodSnapshot } from "@/models/PeriodSnapshot";
import { IncomeEntry } from "@/models/IncomeEntry";

export type ExportRow = {
  type:
    | "expense"
    | "income"
    | "monthIncome"
    | "fixed"
    | "historyIncome"
    | "historyFixed";
  date: string;
  periodFrom: string;
  periodTo: string;
  group: string;
  category: string;
  title: string;
  author: string;
  amount: number;
  comment: string;
};
const blank = {
  date: "",
  periodFrom: "",
  periodTo: "",
  group: "",
  category: "",
  title: "",
  author: "",
  comment: "",
};

// Власник: усе. Керуючий: усі витрати сім'ї. Учасник: лише свої витрати
export async function getExportRows(user: CurrentUser): Promise<ExportRow[]> {
  await connectDB();

  const familyId = new Types.ObjectId(user.familyId);
  const isAdmin = canManageSettings(user.role);
  const isOwner = canManageAdmins(user.role);

  const [expenses, categories, groups, items, snapshots, incomeEntries] =
    await Promise.all([
      Expense.find(
        isAdmin ? { familyId } : { familyId, createdBy: user.userId },
      )
        .sort({ date: 1 })
        .lean(),
      Category.find({ familyId }).select("name groupId").lean(),
      CategoryGroup.find({ familyId }).select("name").lean(),
      isOwner
        ? BudgetItem.find({ familyId }).sort({ createdAt: 1 }).lean()
        : [],
      isOwner ? PeriodSnapshot.find({ familyId }).sort({ from: 1 }).lean() : [],
      IncomeEntry.find(
        isAdmin ? { familyId } : { familyId, createdBy: user.userId },
      )
        .sort({ date: 1 })
        .lean(),
    ]);

  const groupNames = new Map(groups.map((g) => [g._id.toString(), g.name]));
  const categoryInfo = new Map(
    categories.map((c) => [
      c._id.toString(),
      { name: c.name, group: groupNames.get(c.groupId.toString()) ?? "" },
    ]),
  );

  return [
    ...expenses.map((expense): ExportRow => {
      const category = categoryInfo.get(expense.categoryId.toString());

      return {
        ...blank,
        type: "expense",
        date: expense.date,
        group: category?.group ?? "",
        category: category?.name ?? "",
        author: expense.createdByName,
        amount: expense.amount,
        comment: expense.comment ?? "",
      };
    }),

    ...incomeEntries.map(
      (entry): ExportRow => ({
        ...blank,
        type: "monthIncome",
        date: entry.date,
        title: entry.title,
        author: entry.createdByName,
        amount: entry.amount,
        comment: entry.comment ?? "",
      }),
    ),

    ...items.map(
      (item): ExportRow => ({
        ...blank,
        type: item.type,
        title: item.title,
        amount: item.amount,
      }),
    ),

    ...snapshots.flatMap((snapshot) =>
      snapshot.items.map(
        (item): ExportRow => ({
          ...blank,
          type: item.type === "income" ? "historyIncome" : "historyFixed",
          periodFrom: snapshot.from,
          periodTo: snapshot.to,
          title: item.title,
          amount: item.amount,
        }),
      ),
    ),
  ];
}
