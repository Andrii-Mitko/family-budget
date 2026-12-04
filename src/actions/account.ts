"use server";

import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { deleteAccount, verifyPassword } from "@/lib/account";
import type { FormState } from "@/lib/form-state";
import { isRateLimited, limits } from "@/lib/rate-limit";
import { requireUser } from "@/lib/session";

const passwordSchema = z.string().min(1);

export async function deleteAccountAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const t = await getTranslations("errors");

  // Без ліміту пароль можна підбирати через цю дію
  if (await isRateLimited([limits.accountDelete, user.userId])) {
    return { error: t("tooManyRequests") };
  }

  const parsed = passwordSchema.safeParse(formData.get("password"));
  if (!parsed.success) return { error: t("required") };

  try {
    if (!(await verifyPassword(user.userId, parsed.data))) {
      return { error: t("invalidPassword") };
    }

    await deleteAccount(user);
  } catch {
    return { error: t("unknown") };
  }

  redirect("/login");
}
