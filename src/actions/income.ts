"use server";

import { revalidatePath } from "next/cache";
import { getTranslations } from "next-intl/server";
import { getFormValues, type FormState } from "@/lib/form-state";
import { requireUser } from "@/lib/session";
import { objectIdSchema, requestIdSchema } from "@/lib/validations/budget";
import {
  createIncomeEntrySchema,
  createIncomeEntryUpdateSchema,
  toIncomeMessages,
} from "@/lib/validations/income";
import {
  createIncome,
  deleteIncome,
  updateIncome,
  type IncomeErrorCode,
} from "@/services/income";
import { translateFieldErrors } from "@/lib/field-errors";

type Translator = Awaited<ReturnType<typeof getTranslations<"errors">>>;

const revalidate = (): void => {
  revalidatePath("/", "layout");
};

// Код помилки з сервісу → текст поточною мовою
const errorText = (t: Translator, code: IncomeErrorCode): string => {
  switch (code) {
    case "closed":
    case "ownerOnly":
    case "notAuthor":
      return t(`denied.${code}`);
    default:
      return t(code);
  }
};

export async function addIncomeEntryAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const t = await getTranslations("errors");
  const values = getFormValues(formData);

  const parsed = createIncomeEntrySchema(toIncomeMessages(t)).safeParse(
    Object.fromEntries(formData),
  );

  if (!parsed.success) {
    return { fieldErrors: await translateFieldErrors(parsed.error), values };
  }

  const requestId = requestIdSchema.safeParse(formData.get("requestId")).data;
  const result = await createIncome(user, parsed.data, requestId);

  // Усі помилки створення стосуються дати, тому показуємо їх під полем
  if (!result.ok) {
    return { fieldErrors: { date: [errorText(t, result.code)] }, values };
  }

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

  const parsed = createIncomeEntryUpdateSchema(toIncomeMessages(t)).safeParse(
    Object.fromEntries(formData),
  );

  if (!parsed.success) {
    return { fieldErrors: await translateFieldErrors(parsed.error), values };
  }

  const { id, ...data } = parsed.data;
  const result = await updateIncome(user, id, data);

  if (!result.ok) {
    const message = errorText(t, result.code);

    return result.code === "futureDate"
      ? { fieldErrors: { date: [message] }, values }
      : { error: message, values };
  }

  revalidate();

  return { success: true };
}

export async function deleteIncomeEntryAction(
  formData: FormData,
): Promise<void> {
  const user = await requireUser();
  const id = objectIdSchema.safeParse(formData.get("id"));

  if (!id.success) {
    return;
  }

  const result = await deleteIncome(user, id.data);

  if (result.ok) {
    revalidate();
  }
}
