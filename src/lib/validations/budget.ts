import { z } from "zod";
import { GROUP_ICONS } from "@/lib/group-icons";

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

export const expenseSchema = z.object({
  categoryId: objectIdSchema,
  amount,
  date: isoDate,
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

// Порожнє значення з <select> або відсутнє поле означає «без підрозділу»
export const optionalObjectIdSchema = z
  .union([z.literal(""), objectIdSchema])
  .nullish()
  .transform((value) => value || null);

export const subgroupSchema = z.object({
  groupId: objectIdSchema,
  name: z.string().trim().min(1).max(50),
});

export const categoryPlacementSchema = z.object({
  id: objectIdSchema,
  subgroupId: optionalObjectIdSchema,
});
