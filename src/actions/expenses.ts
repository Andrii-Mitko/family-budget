"use server";

import { revalidatePath } from "next/cache";
import { Types } from "mongoose";
import { z } from "zod";
import { writeAudit } from "@/lib/audit";
import { connectDB } from "@/lib/db";
import { getFormValues, type FormState } from "@/lib/form-state";
import { canManageSettings } from "@/lib/permissions";
import { requireUser } from "@/lib/session";
import { expenseSchema, objectIdSchema } from "@/lib/validations/budget";
import { Category } from "@/models/Category";
import { Expense } from "@/models/Expense";
import { Period } from "@/models/Period";

const revalidate = (): void => {
  revalidatePath("/");
  revalidatePath("/expenses");
};

export async function addExpenseAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const values = getFormValues(formData);
  const parsed = expenseSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values };
  }

  await connectDB();

  const familyId = new Types.ObjectId(user.familyId);

  // familyId береться із сесії, тому чужу категорію вказати неможливо
  const [period, category] = await Promise.all([
    Period.findOne({ familyId, isActive: true }),
    Category.findOne({
      _id: parsed.data.categoryId,
      familyId,
      isHidden: false,
    }),
  ]);

  if (!period) {
    return { error: "Період ще не налаштовано", values };
  }

  if (!category) {
    return { error: "Категорію не знайдено", values };
  }

  if (
    parsed.data.date < period.startDate ||
    parsed.data.date > period.endDate
  ) {
    return { fieldErrors: { date: ["Дата поза періодом"] }, values };
  }

  const expense = await Expense.create({
    familyId,
    periodId: period._id,
    categoryId: category._id,
    amount: parsed.data.amount,
    date: parsed.data.date,
    createdBy: user.userId,
    createdByName: user.displayName,
    updatedBy: user.userId,
  });

  await writeAudit({
    actor: user,
    action: "expense.create",
    entity: "Expense",
    entityId: expense._id.toString(),
    details: {
      category: category.name,
      amount: parsed.data.amount,
      date: parsed.data.date,
    },
  });

  revalidate();

  return {};
}

export async function deleteExpenseAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const id = objectIdSchema.safeParse(formData.get("id"));

  if (!id.success) {
    return;
  }

  await connectDB();

  const expense = await Expense.findOne({
    _id: id.data,
    familyId: new Types.ObjectId(user.familyId),
  });

  if (!expense) {
    return;
  }

  // Видалити може лише автор або керуючий
  if (!canManageSettings(user.role) && expense.createdBy !== user.userId) {
    return;
  }

  await expense.deleteOne();

  await writeAudit({
    actor: user,
    action: "expense.delete",
    entity: "Expense",
    entityId: id.data,
    details: { amount: expense.amount, date: expense.date },
  });

  revalidate();
}
