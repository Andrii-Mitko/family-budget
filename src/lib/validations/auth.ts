import { z } from "zod";
import { normalizeInviteCode } from "@/lib/invite-code";

const login = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Мінімум 3 символи")
  .max(30, "Не більше 30 символів")
  .regex(/^[a-z0-9_.]+$/, "Лише латиниця, цифри, _ та .");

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
    login,
    password,
  }),
  z.object({
    mode: z.literal("join"),
    inviteCode,
    displayName,
    login,
    password,
  }),
]);

export const loginSchema = z.object({
  login,
  password: z.string().min(1, "Введіть пароль"),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
