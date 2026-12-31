import { z } from "zod";
import { getLastDay } from "@/lib/budget-schedule";
import { getTodayIso } from "@/lib/format";
import { GROUP_ICONS } from "@/lib/group-icons";
import { COMMENT_MAX_LENGTH } from "@/lib/comment";
import { toMonthKey } from "@/lib/period";

// Перевіряє і формат, і те, що такий день є в календарі: 2026-02-30 не пройде
export const isoDate = z.iso.date("validation.invalidDate");

export const objectIdSchema = z
  .string()
  .regex(/^[a-f\d]{24}$/i, "validation.invalidId");

// Номер, за яким сервер упізнає повтор того самого запиту
export const requestIdSchema = z
  .string()
  .regex(/^[\w-]{16,64}$/, "validation.invalidId");

const groupIcon = z
  .union([z.enum(GROUP_ICONS), z.literal("")])
  .optional()
  .transform((value) => value || undefined);

const name = z
  .string()
  .trim()
  .min(1, "validation.titleRequired")
  .max(50, "validation.nameTooLong");

const amount = z.coerce
  .number()
  .positive("validation.amountPositive")
  .max(100_000_000, "validation.amountTooLarge");

const comment = z
  .string()
  .trim()
  .max(COMMENT_MAX_LENGTH, "validation.commentTooLong")
  .optional()
  .transform((value) => value || undefined);

export const expenseSchema = z.object({
  categoryId: objectIdSchema,
  amount,
  date: isoDate,
  comment,
});

// Дата й нагадування постійної статті. Усе необов'язкове: старий застосунок
// цих полів не надсилає, і тоді збережене лишається як є
const schedule = {
  // Лише число, яке є в поточному місяці; null вимикає дату
  day: z
    .number("validation.dayInvalid")
    .int("validation.dayInvalid")
    .min(1, "validation.dayInvalid")
    .refine(
      (day) => day <= getLastDay(toMonthKey(getTodayIso())),
      "validation.dayInvalid",
    )
    .nullable()
    .optional(),
  remindApp: z.boolean().optional(),
  remindEmail: z.boolean().optional(),
};

export const budgetItemSchema = z.object({
  type: z.enum(["income", "fixed"]),
  title: z.string().trim().min(1, "validation.titleRequired").max(100),
  amount,
  ...schedule,
});

export const budgetItemUpdateSchema = z.object({
  id: objectIdSchema,
  title: z.string().trim().min(1, "validation.titleRequired").max(100),
  amount,
  ...schedule,
});

export const budgetItemPaidSchema = z.object({ paid: z.boolean() });

export const groupSchema = z.object({ name, icon: groupIcon });
export const groupUpdateSchema = groupSchema.extend({ id: objectIdSchema });
export const categorySchema = z.object({ name, groupId: objectIdSchema });
export const renameSchema = z.object({ id: objectIdSchema, name });
export const displayNameSchema = z.object({ displayName: name });

export const memberRoleSchema = z.object({
  id: objectIdSchema,
  role: z.enum(["admin", "member"]),
});

export type ExpenseInput = z.infer<typeof expenseSchema>;
