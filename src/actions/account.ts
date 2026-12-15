"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { z } from "zod";
import type { FormState } from "@/lib/form-state";
import { requireAdmin, requireUser } from "@/lib/session";
import { objectIdSchema } from "@/lib/validations/budget";
import { deleteOwnAccount, removeFamilyMember } from "@/services/account";

const passwordSchema = z.string().min(1);

export async function deleteAccountAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const t = await getTranslations("errors");

  const parsed = passwordSchema.safeParse(formData.get("password"));

  if (!parsed.success) {
    return { error: t("required") };
  }

  const result = await deleteOwnAccount(user, parsed.data);

  if (!result.ok) {
    return { error: t(result.code) };
  }

  redirect("/login");
}

const removeMemberSchema = z.object({
  id: objectIdSchema,
  password: z.string().min(1),
});

// Видалити акаунт іншого учасника; права й пароль перевіряє сервіс
export async function removeMemberAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const admin = await requireAdmin();
  const t = await getTranslations("errors");

  const parsed = removeMemberSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return { error: t("required") };
  }

  const result = await removeFamilyMember(
    admin,
    parsed.data.id,
    parsed.data.password,
  );

  if (!result.ok) {
    return { error: t(result.code) };
  }

  revalidatePath("/", "layout");

  return { success: true };
}
