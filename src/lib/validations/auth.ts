import { z } from "zod";

import { isCommonPassword } from "@/lib/common-passwords";
import { normalizeInviteCode } from "@/lib/invite-code";

// Тексти помилок — ключі "validation.*"; перекладає їх translateFieldErrors

// Пошту нормалізуємо, щоб A@mail.com і a@mail.com не були різними акаунтами
const email = z
  .string()
  .trim()
  .toLowerCase()
  .max(100, "validation.emailTooLong")
  .pipe(z.email("validation.invalidEmail"));

const password = z
  .string()
  .min(8, "validation.passwordMin")
  .max(72)
  .refine((value) => !isCommonPassword(value), "validation.passwordTooCommon");

const familyName = z
  .string()
  .trim()
  .min(2, "validation.familyNameRequired")
  .max(50);

const displayName = z.string().trim().min(1, "validation.nameRequired").max(50);

const inviteCode = z
  .string()
  .transform(normalizeInviteCode)
  .pipe(z.string().length(8, "validation.inviteCodeLength"));

export const registerSchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("create"),
    familyName,
    displayName,
    email,
    password,
  }),
  z.object({
    mode: z.literal("join"),
    inviteCode,
    displayName,
    email,
    password,
  }),
]);

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "validation.passwordRequired"),
});

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z
  .object({
    token: z.string().min(1),
    password,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "validation.passwordsMismatch",
    path: ["confirmPassword"],
  });

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
