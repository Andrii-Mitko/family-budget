"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import type { Types } from "mongoose";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { seedDefaultCategories } from "@/lib/default-categories";
import { createFamily } from "@/lib/family";
import { getFormValues, type FormState } from "@/lib/form-state";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from "@/lib/validations/auth";
import { Family } from "@/models/Family";
import { Member } from "@/models/Member";

export async function registerAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const values = getFormValues(formData);
  const parsed = registerSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values };
  }

  const { data } = parsed;
  const { displayName, email, password } = data;

  await connectDB();

  let familyId: Types.ObjectId;

  if (data.mode === "create") {
    familyId = (await createFamily(data.familyName))._id;
  } else {
    const family = await Family.findOne({ inviteCode: data.inviteCode })
      .select("_id")
      .lean();

    if (!family) {
      return { fieldErrors: { inviteCode: ["Невірний код сім’ї"] }, values };
    }

    familyId = family._id;
  }

  let userId: string;

  try {
    const result = await auth.api.signUpEmail({
      body: { name: displayName, email, password },
    });
    userId = result.user.id;
  } catch {
    // Не лишаємо порожню сім’ю, якщо реєстрація не вдалась
    if (data.mode === "create") {
      await Family.deleteOne({ _id: familyId });
    }

    return {
      error: "Не вдалося зареєструватись. Можливо, ця пошта вже використана",
      values,
    };
  }

  // Засновник одразу активний, інші чекають підтвердження керуючого
  await Member.create({
    familyId,
    userId,
    displayName,
    role: data.mode === "create" ? "owner" : "member",
    status: data.mode === "create" ? "active" : "pending",
  });

  if (data.mode === "create") {
    try {
      await seedDefaultCategories(familyId, userId);
    } catch (error) {
      // Акаунт уже створено, тому не ламаємо реєстрацію, категорії можна додати вручну
      console.error("Не вдалося створити категорії за замовчуванням", error);
    }
  }

  redirect(data.mode === "create" ? "/" : "/pending");
}

export async function loginAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const values = getFormValues(formData);
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values };
  }

  try {
    await auth.api.signInEmail({
      body: { email: parsed.data.email, password: parsed.data.password },
    });
  } catch {
    return { error: "Невірна пошта або пароль", values };
  }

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
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values };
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
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values };
  }

  try {
    await auth.api.resetPassword({
      body: { newPassword: parsed.data.password, token: parsed.data.token },
    });
  } catch {
    return {
      error: "Посилання недійсне або застаріло. Запросіть нове",
      values,
    };
  }

  redirect("/login");
}
