"use server";

import { revalidatePath } from "next/cache";
import { Types } from "mongoose";
import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { writeAudit } from "@/lib/audit";
import { connectDB } from "@/lib/db";
import { getTodayIso } from "@/lib/format";
import { getFormValues, type FormState } from "@/lib/form-state";
import { canManageSettings } from "@/lib/permissions";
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

export async function addIncomeEntryAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const t = await getTranslations("errors");
  const values = getFormValues(formData);

  const parsed = createIncomeEntrySchema(toMessages(t)).safeParse(
    Object.fromEntries(formData),
  );

  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values };
  }

  if (parsed.data.date > getTodayIso()) {
    return { fieldErrors: { date: [t("futureDate")] }, values };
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

  revalidatePath("/", "layout");

  return { success: true };
}

export async function updateIncomeEntryAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const t = await getTranslations("errors");
  const values = getFormValues(formData);

  const parsed = createIncomeEntryUpdateSchema(toMessages(t)).safeParse(
    Object.fromEntries(formData),
  );

  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values };
  }

  if (parsed.data.date > getTodayIso()) {
    return { fieldErrors: { date: [t("futureDate")] }, values };
  }

  await connectDB();

  const entry = await IncomeEntry.findOne({
    _id: parsed.data.id,
    familyId: new Types.ObjectId(user.familyId),
  });

  // Чужий запис і відсутній відповідають однаково, щоб не підказувати, що він існує
  if (
    !entry ||
    (!canManageSettings(user.role) && entry.createdBy !== user.userId)
  ) {
    return { error: t("incomeNotFound"), values };
  }

  // Суму переносу рахує система, тому редагувати його не можна, лише видалити
  if (entry.carryoverFrom) {
    return { error: t("carryoverReadonly"), values };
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

  revalidatePath("/", "layout");

  return { success: true };
}

export async function deleteIncomeEntryAction(
  formData: FormData,
): Promise<void> {
  const user = await requireUser();
  const id = objectIdSchema.safeParse(formData.get("id"));

  if (!id.success) return;

  await connectDB();

  const entry = await IncomeEntry.findOne({
    _id: id.data,
    familyId: new Types.ObjectId(user.familyId),
  });

  if (!entry) return;

  // Видалити може лише автор або керуючий
  if (!canManageSettings(user.role) && entry.createdBy !== user.userId) {
    return;
  }

  await entry.deleteOne();

  await writeAudit({
    actor: user,
    action: "income.delete",
    entity: "IncomeEntry",
    entityId: id.data,
    details: { title: entry.title, amount: entry.amount, date: entry.date },
  });

  revalidatePath("/", "layout");
}
