import { z } from "zod";
import { COMMENT_MAX_LENGTH } from "@/lib/comment";
import { objectIdSchema } from "@/lib/validations/budget";

export type IncomeErrorMessages = {
  required: string;
  titleTooLong: string;
  invalidAmount: string;
  invalidDate: string;
  commentTooLong: string;
};

export const createIncomeEntrySchema = (m: IncomeErrorMessages) =>
  z.object({
    title: z.string().trim().min(1, m.required).max(100, m.titleTooLong),
    amount: z.coerce
      .number({ error: m.invalidAmount })
      .positive(m.invalidAmount)
      .max(1_000_000_000, m.invalidAmount),
    date: z.iso.date(m.invalidDate),
    // Порожній коментар не зберігаємо
    comment: z
      .string()
      .trim()
      .max(COMMENT_MAX_LENGTH, m.commentTooLong)
      .optional()
      .transform((value) => value || undefined),
  });

export const createIncomeEntryUpdateSchema = (m: IncomeErrorMessages) =>
  createIncomeEntrySchema(m).extend({ id: objectIdSchema });

export type IncomeEntryInput = z.infer<
  ReturnType<typeof createIncomeEntrySchema>
>;

// Тексти помилок валідації поточною мовою (t — перекладач простору "errors")
export const toIncomeMessages = (
  t: (key: keyof IncomeErrorMessages) => string,
): IncomeErrorMessages => ({
  required: t("required"),
  titleTooLong: t("titleTooLong"),
  invalidAmount: t("invalidAmount"),
  invalidDate: t("invalidDate"),
  commentTooLong: t("commentTooLong"),
});
