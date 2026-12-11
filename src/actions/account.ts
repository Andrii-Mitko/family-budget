"use server";

import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { z } from "zod";
import type { FormState } from "@/lib/form-state";
import { requireUser } from "@/lib/session";
import { deleteOwnAccount } from "@/services/account";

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
