import { z } from "zod";
import { GROUP_ICONS } from "@/lib/group-icons";
import { COMMENT_MAX_LENGTH } from "@/lib/comment";

export const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Невірна дата");

export const objectIdSchema = z
  .string()
  .regex(/^[a-f\d]{24}$/i, "Невірний ідентифікатор");

const groupIcon = z
  .union([z.enum(GROUP_ICONS), z.literal("")])
  .optional()
  .transform((value) => value || undefined);

const name = z
  .string()
  .trim()
  .min(1, "Вкажіть назву")
  .max(50, "Не більше 50 символів");

const amount = z.coerce
  .number()
  .positive("Сума має бути більшою за 0")
  .max(100_000_000, "Занадто велика сума");

const comment = z
  .string()
  .trim()
  .max(COMMENT_MAX_LENGTH, `Не більше ${COMMENT_MAX_LENGTH} символів`)
  .optional()
  .transform((value) => value || undefined);

export const expenseSchema = z.object({
  categoryId: objectIdSchema,
  amount,
  date: isoDate,
  comment,
});

export const budgetItemSchema = z.object({
  type: z.enum(["income", "fixed"]),
  title: z.string().trim().min(1, "Вкажіть назву").max(100),
  amount,
});

export const budgetItemUpdateSchema = z.object({
  id: objectIdSchema,
  title: z.string().trim().min(1, "Вкажіть назву").max(100),
  amount,
});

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
