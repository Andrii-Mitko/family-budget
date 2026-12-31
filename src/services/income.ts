import "server-only";
import { Types } from "mongoose";
import { writeAudit } from "@/lib/audit";
import { connectDB } from "@/lib/db";
import { getEditDenial, type EditDenial } from "@/lib/edit-window";
import { getTodayIso } from "@/lib/format";
import { isDuplicateError } from "@/lib/mongo-errors";
import { syncPreviousCarryover } from "@/lib/period-history";
import type { CurrentUser } from "@/lib/session";
import type { IncomeEntryInput } from "@/lib/validations/income";
import { IncomeEntry } from "@/models/IncomeEntry";

export type IncomeErrorCode =
  EditDenial | "futureDate" | "incomeNotFound" | "carryoverReadonly";

export type IncomeResult =
  { ok: true; id: string } | { ok: false; code: IncomeErrorCode };

// Дохід, який цей самий запит уже зберіг, якщо відповідь тоді не дійшла
async function findRepeated(
  user: CurrentUser,
  requestId: string | undefined,
  today: string,
): Promise<IncomeResult | null> {
  if (!requestId) {
    return null;
  }

  const entry = await IncomeEntry.findOne({
    familyId: new Types.ObjectId(user.familyId),
    requestId,
  })
    .select("date")
    .lean();

  if (!entry) {
    return null;
  }

  // Перший запит могло обірвати до перерахунку залишку
  await syncPreviousCarryover(user.familyId, [entry.date], today);

  return { ok: true, id: entry._id.toString() };
}

export async function createIncome(
  user: CurrentUser,
  data: IncomeEntryInput,
  requestId?: string,
): Promise<IncomeResult> {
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

  // Поточний місяць: усі; попередній: лише глава сім’ї; старіші: ніхто
  const denial = getEditDenial(user, data.date, today);

  if (denial) {
    return { ok: false, code: denial };
  }

  // familyId беремо із сесії, а не із запиту
  const entry = await IncomeEntry.create({
    familyId: new Types.ObjectId(user.familyId),
    title: data.title,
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
  if (!entry) {
    return createIncome(user, data, requestId);
  }

  await writeAudit({
    actor: user,
    action: "income.create",
    entity: "IncomeEntry",
    entityId: entry._id.toString(),
    details: {
      title: data.title,
      amount: data.amount,
      date: data.date,
      comment: data.comment,
    },
  });

  await syncPreviousCarryover(user.familyId, [data.date], today);

  return { ok: true, id: entry._id.toString() };
}

export async function updateIncome(
  user: CurrentUser,
  id: string,
  data: IncomeEntryInput,
): Promise<IncomeResult> {
  const today = getTodayIso();

  if (data.date > today) {
    return { ok: false, code: "futureDate" };
  }

  await connectDB();

  const entry = await IncomeEntry.findOne({
    _id: id,
    familyId: new Types.ObjectId(user.familyId),
  });

  if (!entry) {
    return { ok: false, code: "incomeNotFound" };
  }

  // Суму переносу рахує система, тому редагувати його не можна, лише видалити
  if (entry.carryoverFrom) {
    return { ok: false, code: "carryoverReadonly" };
  }

  // Обидві дати: не можна ні змінити закритий місяць, ні перенести запис у нього
  const denial =
    getEditDenial(user, entry.date, today, entry.createdBy) ??
    getEditDenial(user, data.date, today, entry.createdBy);

  if (denial) {
    return { ok: false, code: denial };
  }

  const previous = {
    title: entry.title,
    amount: entry.amount,
    date: entry.date,
    comment: entry.comment,
  };

  entry.title = data.title;
  entry.amount = data.amount;
  entry.date = data.date;
  // undefined видаляє коментар з документа
  entry.comment = data.comment;
  entry.updatedBy = user.userId;

  await entry.save();

  await writeAudit({
    actor: user,
    action: "income.update",
    entity: "IncomeEntry",
    entityId: id,
    details: {
      previous,
      updated: {
        title: data.title,
        amount: data.amount,
        date: data.date,
        comment: data.comment,
      },
    },
  });

  await syncPreviousCarryover(user.familyId, [previous.date, data.date], today);

  return { ok: true, id };
}

export async function deleteIncome(
  user: CurrentUser,
  id: string,
): Promise<IncomeResult> {
  const today = getTodayIso();

  await connectDB();

  const entry = await IncomeEntry.findOne({
    _id: id,
    familyId: new Types.ObjectId(user.familyId),
  });

  if (!entry) {
    return { ok: false, code: "incomeNotFound" };
  }

  const denial = getEditDenial(user, entry.date, today, entry.createdBy);

  if (denial) {
    return { ok: false, code: denial };
  }

  await entry.deleteOne();

  await writeAudit({
    actor: user,
    action: "income.delete",
    entity: "IncomeEntry",
    entityId: id,
    details: {
      title: entry.title,
      amount: entry.amount,
      date: entry.date,
      comment: entry.comment,
    },
  });

  await syncPreviousCarryover(user.familyId, [entry.date], today);

  return { ok: true, id };
}
