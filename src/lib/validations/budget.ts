import { z } from "zod";

export const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Невірна дата");

export const objectIdSchema = z
  .string()
  .regex(/^[a-f\d]{24}$/i, "Невірний ідентифікатор");

const name = z
  .string()
  .trim()
  .min(1, "Вкажіть назву")
  .max(50, "Не більше 50 символів");

const amount = z.coerce
  .number()
  .positive("Сума має бути більшою за 0")
  .max(100_000_000, "Занадто велика сума");

export const expenseSchema = z.object({
  categoryId: objectIdSchema,
  amount,
  date: isoDate,
});

export const periodStartDaySchema = z.object({
  periodStartDay: z.coerce
    .number()
    .int()
    .min(1, "Від 1 до 28")
    .max(28, "Від 1 до 28"),
});

export const budgetItemSchema = z.object({
  type: z.enum(["income", "fixed"]),
  title: z.string().trim().min(1, "Вкажіть назву").max(100),
  amount,
});

export const groupSchema = z.object({ name });
export const categorySchema = z.object({ name, groupId: objectIdSchema });
export const renameSchema = z.object({ id: objectIdSchema, name });
export const displayNameSchema = z.object({ displayName: name });

export const memberRoleSchema = z.object({
  id: objectIdSchema,
  role: z.enum(["admin", "member"]),
});

export type ExpenseInput = z.infer<typeof expenseSchema>;
