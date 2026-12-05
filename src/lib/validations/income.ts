import { z } from "zod";

export type IncomeErrorMessages = {
  required: string;
  titleTooLong: string;
  invalidAmount: string;
  invalidDate: string;
};

export const createIncomeEntrySchema = (m: IncomeErrorMessages) =>
  z.object({
    title: z.string().trim().min(1, m.required).max(100, m.titleTooLong),
    amount: z.coerce
      .number({ error: m.invalidAmount })
      .positive(m.invalidAmount)
      .max(1_000_000_000, m.invalidAmount),
    date: z.iso.date(m.invalidDate),
  });
