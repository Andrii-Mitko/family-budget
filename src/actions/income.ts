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
import { createIncomeEntrySchema } from "@/lib/validations/income";
import { IncomeEntry } from "@/models/IncomeEntry";

export async function addIncomeEntryAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const t = await getTranslations("errors");
  const values = getFormValues(formData);

  const schema = createIncomeEntrySchema({
    required: t("required"),
    titleTooLong: t("titleTooLong"),
    invalidAmount: t("invalidAmount"),
    invalidDate: t("invalidDate"),
  });
  const parsed = schema.safeParse(Object.fromEntries(formData));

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
