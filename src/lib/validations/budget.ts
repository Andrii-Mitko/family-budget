import { z } from "zod";

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Невірна дата");

const amount = z.coerce
  .number()
  .positive("Сума має бути більшою за 0")
  .max(100_000_000, "Занадто велика сума");

export const periodSchema = z
  .object({ startDate: isoDate, endDate: isoDate })
  .refine((value) => value.startDate <= value.endDate, {
    message: "Початок не може бути пізніше завершення",
    path: ["endDate"],
  });

export const budgetItemSchema = z.object({
  type: z.enum(["income", "fixed"]),
  title: z.string().trim().min(1, "Вкажіть назву").max(100),
  amount,
});

export const categorySchema = z.object({
  name: z.string().trim().min(1, "Вкажіть назву").max(50),
});

export const expenseSchema = z.object({
  categoryId: z.string().regex(/^[a-f\d]{24}$/i, "Оберіть категорію"),
  amount,
  date: isoDate,
});

export type PeriodInput = z.infer<typeof periodSchema>;
export type BudgetItemInput = z.infer<typeof budgetItemSchema>;
export type CategoryInput = z.infer<typeof categorySchema>;
export type ExpenseInput = z.infer<typeof expenseSchema>;

export const objectIdSchema = z
  .string()
  .regex(/^[a-f\d]{24}$/i, "Невірний ідентифікатор");

export const memberRoleSchema = z.object({
  id: objectIdSchema,
  role: z.enum(["admin", "member"]),
});
