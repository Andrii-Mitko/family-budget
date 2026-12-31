"use server";

import { revalidatePath } from "next/cache";
import { getTranslations } from "next-intl/server";
import { getFormValues, type FormState } from "@/lib/form-state";
import { requireUser } from "@/lib/session";
import {
  expenseSchema,
  objectIdSchema,
  requestIdSchema,
} from "@/lib/validations/budget";
import {
  createExpense,
  deleteExpense,
  updateExpense,
  type ExpenseErrorCode,
} from "@/services/expenses";
import { translateFieldErrors } from "@/lib/field-errors";

// Оновлює всі сторінки, де показуються витрати (разом з /month і /statistics)
const revalidate = (): void => {
  revalidatePath("/", "layout");
};

type Translator = Awaited<ReturnType<typeof getTranslations<"errors">>>;

// Код помилки з сервісу → текст поточною мовою
const errorText = (t: Translator, code: ExpenseErrorCode): string => {
  switch (code) {
    case "closed":
    case "ownerOnly":
    case "notAuthor":
      return t(`denied.${code}`);
    default:
      return t(code);
  }
};

export async function addExpenseAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const values = getFormValues(formData);
  const parsed = expenseSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return { fieldErrors: await translateFieldErrors(parsed.error), values };
  }

  const requestId = requestIdSchema.safeParse(formData.get("requestId")).data;
  const result = await createExpense(user, parsed.data, requestId);

  if (!result.ok) {
    const t = await getTranslations("errors");
    const message = errorText(t, result.code);

    // Помилки дати показуємо під полем, решту загальним повідомленням
    return result.code === "categoryNotFound"
      ? { error: message, values }
      : { fieldErrors: { date: [message] }, values };
  }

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
    return { fieldErrors: await translateFieldErrors(parsed.error), values };
  }

  const t = await getTranslations("errors");

  if (!id.success) {
    return { error: t("expenseNotFound"), values };
  }

  const result = await updateExpense(user, id.data, parsed.data);

  if (!result.ok) {
    const message = errorText(t, result.code);

    return result.code === "futureDate"
      ? { fieldErrors: { date: [message] }, values }
      : { error: message, values };
  }

  revalidate();

  return { success: true };
}

export async function deleteExpenseAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const id = objectIdSchema.safeParse(formData.get("id"));

  if (!id.success) {
    return;
  }

  const result = await deleteExpense(user, id.data);

  if (result.ok) {
    revalidate();
  }
}
