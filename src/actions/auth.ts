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
import { loginSchema, registerSchema } from "@/lib/validations/auth";
import { Family } from "@/models/Family";
import { Member } from "@/models/Member";
import { forgotPasswordSchema } from "@/lib/validations/auth";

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

export async function forgotPasswordAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const values = getFormValues(formData);
  const parsed = forgotPasswordSchema.safeParse(values);

  if (!parsed.success) {
    return {
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
      values,
    };
  }

  const baseURL = process.env.BETTER_AUTH_URL;

  if (!baseURL) {
    console.error("Не задано BETTER_AUTH_URL");
    return { error: "Не вдалося обробити запит", values };
  }

  try {
    await auth.api.requestPasswordReset({
      body: {
        email: parsed.data.email,
        redirectTo: new URL("/reset-password", baseURL).toString(),
      },
    });
  } catch (error) {
    console.error("Помилка запиту відновлення пароля:", error);
  }

  return { success: true };
}

export async function logoutAction(): Promise<void> {
  await auth.api.signOut({ headers: await headers() });
  redirect("/login");
}
