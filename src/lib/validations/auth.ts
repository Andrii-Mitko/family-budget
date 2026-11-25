import { z } from "zod";
import { normalizeInviteCode } from "@/lib/invite-code";

// Пошту нормалізуємо, щоб A@mail.com і a@mail.com не були різними акаунтами
const email = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Невірна адреса електронної пошти"));

const password = z.string().min(8, "Мінімум 8 символів").max(72);

const familyName = z.string().trim().min(2, "Вкажіть прізвище сім’ї").max(50);

const displayName = z.string().trim().min(1, "Вкажіть ім’я").max(50);

const inviteCode = z
  .string()
  .transform(normalizeInviteCode)
  .pipe(z.string().length(8, "Код має містити 8 символів"));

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
  password: z.string().min(1, "Введіть пароль"),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;

export const forgotPasswordSchema = z.object({
  email,
});

export const resetPasswordSchema = z
  .object({
    password,
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Паролі не збігаються",
    path: ["confirmPassword"],
  });

export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
