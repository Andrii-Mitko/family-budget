"use server";

import { revalidatePath } from "next/cache";
import { Types } from "mongoose";
import { z } from "zod";
import { writeAudit } from "@/lib/audit";
import { connectDB } from "@/lib/db";
import { getTodayIso } from "@/lib/format";
import { getFormValues, type FormState } from "@/lib/form-state";
import { canManageSettings } from "@/lib/permissions";
import { requireUser } from "@/lib/session";
import { expenseSchema, objectIdSchema } from "@/lib/validations/budget";
import { Category } from "@/models/Category";
import { Expense } from "@/models/Expense";

type SessionUser = Awaited<ReturnType<typeof requireUser>>;

// Оновлює всі сторінки, де показуються витрати (разом з /month і /statistics)
const revalidate = (): void => {
  revalidatePath("/", "layout");
};

// String() потрібен, бо createdBy може бути ObjectId
const canModifyExpense = (
  user: SessionUser,
  expense: { createdBy: unknown },
): boolean =>
  canManageSettings(user.role) || String(expense.createdBy) === user.userId;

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

  if (parsed.data.date > getTodayIso()) {
    return {
      fieldErrors: { date: ["Дата не може бути в майбутньому"] },
      values,
    };
  }

  await connectDB();

  const familyId = new Types.ObjectId(user.familyId);

  // familyId береться із сесії, тому чужу категорію вказати неможливо
  const category = await Category.findOne({
    _id: parsed.data.categoryId,
    familyId,
    isHidden: false,
  });

  if (!category) {
    return { error: "Категорію не знайдено", values };
  }

  const expense = await Expense.create({
    familyId,
    categoryId: category._id,
    amount: parsed.data.amount,
    date: parsed.data.date,
    comment: parsed.data.comment,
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
      comment: parsed.data.comment,
    },
  });

  revalidate();

  return { success: true };
}

export async function updateExpenseAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const values = getFormValues(formData);
  const raw = Object.fromEntries(formData);

  const parsed = expenseSchema.safeParse(raw);
  const id = objectIdSchema.safeParse(raw.id);

  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values };
  }

  if (!id.success) {
    return { error: "Невірний ідентифікатор витрати", values };
  }

  if (parsed.data.date > getTodayIso()) {
    return {
      fieldErrors: { date: ["Дата не може бути в майбутньому"] },
      values,
    };
  }

  await connectDB();

  const familyId = new Types.ObjectId(user.familyId);

  const expense = await Expense.findOne({
    _id: id.data,
    familyId,
  });

  if (!expense) {
    return { error: "Витрату не знайдено", values };
  }

  // Редагувати може лише автор або керуючий
  if (!canModifyExpense(user, expense)) {
    return { error: "Недостатньо прав для редагування витрати", values };
  }

  // Поточну категорію дозволяємо, навіть якщо її вже приховали
  const isSameCategory = String(expense.categoryId) === parsed.data.categoryId;

  const category = await Category.findOne({
    _id: parsed.data.categoryId,
    familyId,
    ...(isSameCategory ? {} : { isHidden: false }),
  });

  if (!category) {
    return { error: "Категорію не знайдено", values };
  }

  const previous = {
    categoryId: expense.categoryId.toString(),
    amount: expense.amount,
    date: expense.date,
    comment: expense.comment,
  };

  expense.categoryId = category._id;
  expense.amount = parsed.data.amount;
  expense.date = parsed.data.date;
  expense.comment = parsed.data.comment;
  expense.updatedBy = user.userId;

  await expense.save();

  await writeAudit({
    actor: user,
    action: "expense.update",
    entity: "Expense",
    entityId: expense._id.toString(),
    details: {
      previous,
      updated: {
        categoryId: category._id.toString(),
        category: category.name,
        amount: parsed.data.amount,
        date: parsed.data.date,
        comment: parsed.data.comment,
      },
    },
  });

  revalidate();

  return { success: true };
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
  if (!canModifyExpense(user, expense)) {
    return;
  }

  await expense.deleteOne();

  await writeAudit({
    actor: user,
    action: "expense.delete",
    entity: "Expense",
    entityId: id.data,
    details: {
      amount: expense.amount,
      date: expense.date,
      comment: expense.comment,
    },
  });

  revalidate();
}
