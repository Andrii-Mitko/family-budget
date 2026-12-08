"use server";

import { revalidatePath } from "next/cache";
import { Types } from "mongoose";
import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { writeAudit } from "@/lib/audit";
import { connectDB } from "@/lib/db";
import { getEditDenial } from "@/lib/edit-window";
import { getTodayIso } from "@/lib/format";
import { getFormValues, type FormState } from "@/lib/form-state";
import { syncPreviousCarryover } from "@/lib/period-history";
import { requireUser } from "@/lib/session";
import { objectIdSchema } from "@/lib/validations/budget";
import {
  createIncomeEntrySchema,
  createIncomeEntryUpdateSchema,
  type IncomeErrorMessages,
} from "@/lib/validations/income";
import { IncomeEntry } from "@/models/IncomeEntry";

type Translator = Awaited<ReturnType<typeof getTranslations>>;

const toMessages = (t: Translator): IncomeErrorMessages => ({
  required: t("required"),
  titleTooLong: t("titleTooLong"),
  invalidAmount: t("invalidAmount"),
  invalidDate: t("invalidDate"),
  commentTooLong: t("commentTooLong"),
});

const revalidate = (): void => {
  revalidatePath("/", "layout");
};

export async function addIncomeEntryAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const t = await getTranslations("errors");
  const values = getFormValues(formData);
  const today = getTodayIso();

  const parsed = createIncomeEntrySchema(toMessages(t)).safeParse(
    Object.fromEntries(formData),
  );

  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values };
  }

  if (parsed.data.date > today) {
    return { fieldErrors: { date: [t("futureDate")] }, values };
  }

  // Поточний місяць: усі; попередній: лише глава сім’ї; старіші: ніхто
  const denial = getEditDenial(user, parsed.data.date, today);

  if (denial) {
    return { fieldErrors: { date: [t(`denied.${denial}`)] }, values };
  }

  await connectDB();

  // familyId беремо із сесії, а не з форми
  const entry = await IncomeEntry.create({
    familyId: new Types.ObjectId(user.familyId),
    title: parsed.data.title,
    amount: parsed.data.amount,
    date: parsed.data.date,
    comment: parsed.data.comment,
    createdBy: user.userId,
    createdByName: user.displayName,
    updatedBy: user.userId,
  });

  await writeAudit({
    actor: user,
    action: "income.create",
    entity: "IncomeEntry",
    entityId: entry._id.toString(),
    details: {
      title: parsed.data.title,
      amount: parsed.data.amount,
      date: parsed.data.date,
      comment: parsed.data.comment,
    },
  });

  await syncPreviousCarryover(user.familyId, [parsed.data.date], today);

  revalidate();

  return { success: true };
}

export async function updateIncomeEntryAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const t = await getTranslations("errors");
  const values = getFormValues(formData);
  const today = getTodayIso();

  const parsed = createIncomeEntryUpdateSchema(toMessages(t)).safeParse(
    Object.fromEntries(formData),
  );

  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values };
  }

  if (parsed.data.date > today) {
    return { fieldErrors: { date: [t("futureDate")] }, values };
  }

  await connectDB();

  const entry = await IncomeEntry.findOne({
    _id: parsed.data.id,
    familyId: new Types.ObjectId(user.familyId),
  });

  if (!entry) {
    return { error: t("incomeNotFound"), values };
  }

  // Суму переносу рахує система, тому редагувати його не можна, лише видалити
  if (entry.carryoverFrom) {
    return { error: t("carryoverReadonly"), values };
  }

  // Обидві дати: не можна ні змінити закритий місяць, ні перенести запис у нього
  const denial =
    getEditDenial(user, entry.date, today, entry.createdBy) ??
    getEditDenial(user, parsed.data.date, today, entry.createdBy);

  if (denial) {
    return { error: t(`denied.${denial}`), values };
  }

  const previous = {
    title: entry.title,
    amount: entry.amount,
    date: entry.date,
    comment: entry.comment,
  };

  entry.title = parsed.data.title;
  entry.amount = parsed.data.amount;
  entry.date = parsed.data.date;
  // undefined видаляє коментар з документа
  entry.comment = parsed.data.comment;
  entry.updatedBy = user.userId;

  await entry.save();

  await writeAudit({
    actor: user,
    action: "income.update",
    entity: "IncomeEntry",
    entityId: parsed.data.id,
    details: {
      previous,
      updated: {
        title: parsed.data.title,
        amount: parsed.data.amount,
        date: parsed.data.date,
        comment: parsed.data.comment,
      },
    },
  });

  await syncPreviousCarryover(
    user.familyId,
    [previous.date, parsed.data.date],
    today,
  );

  revalidate();

  return { success: true };
}

export async function deleteIncomeEntryAction(
  formData: FormData,
): Promise<void> {
  const user = await requireUser();
  const id = objectIdSchema.safeParse(formData.get("id"));
  const today = getTodayIso();

  if (!id.success) return;

  await connectDB();

  const entry = await IncomeEntry.findOne({
    _id: id.data,
    familyId: new Types.ObjectId(user.familyId),
  });

  if (!entry) return;

  if (getEditDenial(user, entry.date, today, entry.createdBy)) {
    return;
  }

  await entry.deleteOne();

  await writeAudit({
    actor: user,
    action: "income.delete",
    entity: "IncomeEntry",
    entityId: id.data,
    details: {
      title: entry.title,
      amount: entry.amount,
      date: entry.date,
      comment: entry.comment,
    },
  });

  await syncPreviousCarryover(user.familyId, [entry.date], today);

  revalidate();
}
