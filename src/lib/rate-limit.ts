import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { connectDB } from "@/lib/db";
import { isDuplicateError } from "@/lib/mongo-errors";
import { RateLimit } from "@/models/RateLimit";

export type RateLimitRule = {
  name: string;
  limit: number;
  windowSeconds: number;
};

export const limits = {
  // Вхід: за IP і окремо за email, щоб не підбирали пароль до одного акаунта
  login: { name: "login", limit: 10, windowSeconds: 10 * 60 },
  loginEmail: { name: "login-email", limit: 5, windowSeconds: 15 * 60 },
  register: { name: "register", limit: 5, windowSeconds: 60 * 60 },
  forgotPassword: { name: "forgot", limit: 3, windowSeconds: 15 * 60 },
  resetPassword: { name: "reset", limit: 5, windowSeconds: 15 * 60 },
  avatarUpload: { name: "avatar", limit: 10, windowSeconds: 60 * 60 },
  accountDelete: { name: "account-delete", limit: 3, windowSeconds: 60 * 60 },
  // Кожна спроба перевіряє пароль, тож без ліміту його можна було б підбирати
  memberRemove: { name: "member-remove", limit: 10, windowSeconds: 60 * 60 },
} satisfies Record<string, RateLimitRule>;

export type RateLimitCheck = [rule: RateLimitRule, identifier: string];

// На Vercel x-forwarded-for виставляє платформа, клієнт його підмінити не може
export async function getClientIp(): Promise<string> {
  const headerList = await headers();

  return (
    headerList.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headerList.get("x-real-ip") ||
    "unknown"
  );
}

// Email у базі лімітера зберігаємо лише у вигляді хешу
export const hashKey = (value: string): string =>
  createHash("sha256").update(value.trim().toLowerCase()).digest("hex");

// Фіксоване вікно: лічильник збільшується атомарно, після закінчення вікна починається заново
async function hit(key: string, windowSeconds: number): Promise<number> {
  const now = new Date();
  const nextExpiry = new Date(now.getTime() + windowSeconds * 1000);
  const isActive = { $gt: ["$expiresAt", now] };

  const update = [
    {
      $set: {
        count: { $cond: [isActive, { $add: ["$count", 1] }, 1] },
        expiresAt: { $cond: [isActive, "$expiresAt", nextExpiry] },
      },
    },
  ];

  // Два перші запити можуть одночасно створювати запис, тоді повторюємо один раз
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const result = await RateLimit.findOneAndUpdate({ key }, update, {
        upsert: true,
        returnDocument: "after",
        updatePipeline: true,
      }).lean();

      return result?.count ?? 1;
    } catch (error) {
      if (!isDuplicateError(error) || attempt === 1) {
        throw error;
      }
    }
  }

  return 1;
}

// true, якщо хоча б одне правило перевищено
export async function isRateLimited(
  ...checks: RateLimitCheck[]
): Promise<boolean> {
  await connectDB();

  const counts = await Promise.all(
    checks.map(([rule, identifier]) =>
      hit(`${rule.name}:${identifier}`, rule.windowSeconds),
    ),
  );

  return checks.some(([rule], index) => counts[index] > rule.limit);
}

// Скидає лічильник, наприклад після успішного входу
export async function clearRateLimit(
  rule: RateLimitRule,
  identifier: string,
): Promise<void> {
  await connectDB();
  await RateLimit.deleteOne({ key: `${rule.name}:${identifier}` });
}
