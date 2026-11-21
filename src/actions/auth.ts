"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { getFormValues, type FormState } from "@/lib/form-state";
import { loginSchema, registerSchema } from "@/lib/validations/auth";
import { Family } from "@/models/Family";
import { Member } from "@/models/Member";

const getValues = (formData: FormData): Record<string, string> => {
  const values: Record<string, string> = {};

  for (const [key, value] of formData.entries()) {
    if (typeof value === "string" && key !== "password") {
      values[key] = value;
    }
  }

  return values;
};

export async function registerAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const values = getValues(formData);
  const parsed = registerSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return {
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
      values: getFormValues(formData),
    };
  }

  const { mode, familyName, displayName, login, password } = parsed.data;
  const nameKey = familyName.toLowerCase();

  await connectDB();

  const family = await Family.findOne({ nameKey });

  if (mode === "create" && family) {
    return { error: "Сім’я з такою назвою вже існує", values };
  }

  if (mode === "join" && !family) {
    return { error: "Сім’ю не знайдено", values };
  }

  let userId: string;

  try {
    const result = await auth.api.signUpEmail({
      body: {
        name: displayName,
        email: `${login}@family-budget.local`,
        password,
        username: login,
      },
    });
    userId = result.user.id;
  } catch {
    return {
      error: "Не вдалося зареєструватись. Можливо, логін зайнятий",
      values,
    };
  }

  const familyId =
    family?._id ?? (await Family.create({ name: familyName, nameKey }))._id;

  // Засновник одразу активний, інші чекають підтвердження адміна
  await Member.create({
    familyId,
    userId,
    displayName,
    role: mode === "create" ? "owner" : "member",
    status: mode === "create" ? "active" : "pending",
  });

  redirect(mode === "create" ? "/" : "/pending");
}

export async function loginAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const values = getValues(formData);
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors, values };
  }

  try {
    await auth.api.signInUsername({
      body: { username: parsed.data.login, password: parsed.data.password },
    });
  } catch {
    return { error: "Невірний логін або пароль", values };
  }

  // Якщо статус не active, requireUser перекине на /pending
  redirect("/");
}

export async function logoutAction(): Promise<void> {
  await auth.api.signOut({ headers: await headers() });
  redirect("/login");
}
