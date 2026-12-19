"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { APIError } from "better-auth/api";
import { auth } from "@/lib/auth";
import { getFormValues, type FormState } from "@/lib/form-state";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from "@/lib/validations/auth";
import { getTranslations } from "next-intl/server";
import {
  clearRateLimit,
  getClientIp,
  hashKey,
  isRateLimited,
  limits,
} from "@/lib/rate-limit";
import { registerUser } from "@/services/registration";
import { translateFieldErrors } from "@/lib/field-errors";

// Спільна відповідь, коли ліміт вичерпано
async function tooManyRequests(
  values: FormState["values"],
): Promise<FormState> {
  const t = await getTranslations("errors");

  return { error: t("tooManyRequests"), values };
}

export async function registerAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const values = getFormValues(formData);
  const parsed = registerSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return { fieldErrors: await translateFieldErrors(parsed.error), values };
  }

  // Уся логіка реєстрації в сервісі, тут лише форма та переклад помилок
  const result = await registerUser(parsed.data);

  if (!result.ok) {
    const t = await getTranslations("errors");

    // Помилку коду показуємо під полем, решту загальним повідомленням
    if (result.code === "invalidInviteCode") {
      return { fieldErrors: { inviteCode: [t(result.code)] }, values };
    }

    return { error: t(result.code), values };
  }

  redirect("/verify-email");
}

export async function loginAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const values = getFormValues(formData);
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return { fieldErrors: await translateFieldErrors(parsed.error), values };
  }

  const emailKey = hashKey(parsed.data.email);

  if (
    await isRateLimited(
      [limits.login, await getClientIp()],
      [limits.loginEmail, emailKey],
    )
  ) {
    return tooManyRequests(values);
  }

  try {
    await auth.api.signInEmail({
      body: { email: parsed.data.email, password: parsed.data.password },
    });
  } catch (error) {
    const t = await getTranslations("errors");

    // Пароль правильний, але пошту не підтверджено: новий лист Better Auth уже надіслав
    const isUnverified =
      error instanceof APIError && error.body?.code === "EMAIL_NOT_VERIFIED";

    return {
      error: t(isUnverified ? "emailNotVerified" : "invalidCredentials"),
      values,
    };
  }

  // Успішний вхід обнуляє лічильник для цього email
  await clearRateLimit(limits.loginEmail, emailKey);

  // Якщо статус не active, requireUser перекине на /pending
  redirect("/");
}

export async function logoutAction(): Promise<void> {
  await auth.api.signOut({ headers: await headers() });
  redirect("/login");
}

export async function forgotPasswordAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const values = getFormValues(formData);
  const parsed = forgotPasswordSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return { fieldErrors: await translateFieldErrors(parsed.error), values };
  }

  if (
    await isRateLimited(
      [limits.forgotPassword, await getClientIp()],
      [limits.forgotPassword, hashKey(parsed.data.email)],
    )
  ) {
    return tooManyRequests(values);
  }

  try {
    await auth.api.requestPasswordReset({
      body: { email: parsed.data.email, redirectTo: "/reset-password" },
    });
  } catch (error) {
    // Не розкриваємо, чи існує така пошта, але збій пошти лишаємо в логах
    console.error("Не вдалося надіслати лист відновлення", error);
  }

  return { success: true };
}

export async function resetPasswordAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const values = getFormValues(formData);
  const parsed = resetPasswordSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return { fieldErrors: await translateFieldErrors(parsed.error), values };
  }

  if (await isRateLimited([limits.resetPassword, await getClientIp()])) {
    return tooManyRequests(values);
  }

  try {
    await auth.api.resetPassword({
      body: { newPassword: parsed.data.password, token: parsed.data.token },
    });
  } catch {
    const t = await getTranslations("errors");

    return { error: t("invalidResetLink"), values };
  }

  redirect("/login");
}
