import "server-only";
import { Types } from "mongoose";
import { writeAudit } from "@/lib/audit";
import { connectDB } from "@/lib/db";
import { getEditDenial, type EditDenial } from "@/lib/edit-window";
import { getTodayIso } from "@/lib/format";
import { isDuplicateError } from "@/lib/mongo-errors";
import { syncPreviousCarryover } from "@/lib/period-history";
import type { CurrentUser } from "@/lib/session";
import type { ExpenseInput } from "@/lib/validations/budget";
import { Category } from "@/models/Category";
import { Expense } from "@/models/Expense";

export type ExpenseErrorCode =
  EditDenial | "futureDate" | "categoryNotFound" | "expenseNotFound";

export type ExpenseResult =
  { ok: true; id: string } | { ok: false; code: ExpenseErrorCode };

// Витрата, яку цей самий запит уже зберіг, якщо відповідь тоді не дійшла
async function findRepeated(
  user: CurrentUser,
  requestId: string | undefined,
  today: string,
): Promise<ExpenseResult | null> {
  if (!requestId) {
    return null;
  }

  const expense = await Expense.findOne({
    familyId: new Types.ObjectId(user.familyId),
    requestId,
  })
    .select("date")
    .lean();

  if (!expense) {
    return null;
  }

  // Перший запит могло обірвати до перерахунку залишку
  await syncPreviousCarryover(user.familyId, [expense.date], today);

  return { ok: true, id: expense._id.toString() };
}

export async function createExpense(
  user: CurrentUser,
  data: ExpenseInput,
  requestId?: string,
): Promise<ExpenseResult> {
  const today = getTodayIso();

  await connectDB();

  // Раніше за інші перевірки: до повтору міг закінчитися місяць
  const repeated = await findRepeated(user, requestId, today);

  if (repeated) {
    return repeated;
  }

  if (data.date > today) {
    return { ok: false, code: "futureDate" };
  }

  const denial = getEditDenial(user, data.date, today);

  if (denial) {
    return { ok: false, code: denial };
  }

  const familyId = new Types.ObjectId(user.familyId);

  // familyId береться із сесії, тому чужу категорію вказати неможливо
  const category = await Category.findOne({
    _id: data.categoryId,
    familyId,
    isHidden: false,
  });

  if (!category) {
    return { ok: false, code: "categoryNotFound" };
  }

  const expense = await Expense.create({
    familyId,
    categoryId: category._id,
    amount: data.amount,
    date: data.date,
    comment: data.comment,
    createdBy: user.userId,
    createdByName: user.displayName,
    updatedBy: user.userId,
    requestId,
  }).catch((error: unknown) => {
    if (requestId && isDuplicateError(error)) {
      return null;
    }

    throw error;
  });

  // Той самий запит паралельно встиг першим
  if (!expense) {
    return createExpense(user, data, requestId);
  }

  await writeAudit({
    actor: user,
    action: "expense.create",
    entity: "Expense",
    entityId: expense._id.toString(),
    details: {
      category: category.name,
      amount: data.amount,
      date: data.date,
      comment: data.comment,
    },
  });

  await syncPreviousCarryover(user.familyId, [data.date], today);

  return { ok: true, id: expense._id.toString() };
}

export async function updateExpense(
  user: CurrentUser,
  id: string,
  data: ExpenseInput,
): Promise<ExpenseResult> {
  const today = getTodayIso();

  if (data.date > today) {
    return { ok: false, code: "futureDate" };
  }

  await connectDB();

  const familyId = new Types.ObjectId(user.familyId);
  const expense = await Expense.findOne({ _id: id, familyId });

  if (!expense) {
    return { ok: false, code: "expenseNotFound" };
  }

  // Перевіряємо обидві дати: не можна ні змінити закритий місяць, ні перенести витрату в нього.
  // String() потрібен, бо createdBy може бути ObjectId
  const author = String(expense.createdBy);
  const denial =
    getEditDenial(user, expense.date, today, author) ??
    getEditDenial(user, data.date, today, author);

  if (denial) {
    return { ok: false, code: denial };
  }

  // Поточну категорію дозволяємо, навіть якщо її вже приховали
  const isSameCategory = String(expense.categoryId) === data.categoryId;

  const category = await Category.findOne({
    _id: data.categoryId,
    familyId,
    ...(isSameCategory ? {} : { isHidden: false }),
  });

  if (!category) {
    return { ok: false, code: "categoryNotFound" };
  }

  const previous = {
    categoryId: expense.categoryId.toString(),
    amount: expense.amount,
    date: expense.date,
    comment: expense.comment,
  };

  expense.categoryId = category._id;
  expense.amount = data.amount;
  expense.date = data.date;
  expense.comment = data.comment;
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
        amount: data.amount,
        date: data.date,
        comment: data.comment,
      },
    },
  });

  await syncPreviousCarryover(user.familyId, [previous.date, data.date], today);

  return { ok: true, id };
}

export async function deleteExpense(
  user: CurrentUser,
  id: string,
): Promise<ExpenseResult> {
  const today = getTodayIso();

  await connectDB();

  const expense = await Expense.findOne({
    _id: id,
    familyId: new Types.ObjectId(user.familyId),
  });

  if (!expense) {
    return { ok: false, code: "expenseNotFound" };
  }

  const denial = getEditDenial(
    user,
    expense.date,
    today,
    String(expense.createdBy),
  );

  if (denial) {
    return { ok: false, code: denial };
  }

  await expense.deleteOne();

  await writeAudit({
    actor: user,
    action: "expense.delete",
    entity: "Expense",
    entityId: id,
    details: {
      amount: expense.amount,
      date: expense.date,
      comment: expense.comment,
    },
  });

  await syncPreviousCarryover(user.familyId, [expense.date], today);

  return { ok: true, id };
}
