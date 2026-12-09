import "server-only";
import { NextResponse } from "next/server";
import { getTranslations } from "next-intl/server";
import { apiError, type ApiLocale } from "@/lib/api";
import {
  createIncomeEntrySchema,
  toIncomeMessages,
} from "@/lib/validations/income";
import type { IncomeErrorCode, IncomeResult } from "@/services/income";

const STATUS_BY_CODE: Record<IncomeErrorCode, number> = {
  futureDate: 400,
  closed: 403,
  ownerOnly: 403,
  notAuthor: 403,
  carryoverReadonly: 403,
  incomeNotFound: 404,
};

// Схема з текстами помилок мовою запиту, щоб fieldErrors були зрозумілі
export async function getIncomeSchema({ locale }: ApiLocale) {
  const t = await getTranslations({ locale, namespace: "errors" });

  return createIncomeEntrySchema(toIncomeMessages(t));
}

// Спільна відповідь для POST/PATCH/DELETE доходів: { id } або { code }
export function incomeResponse(
  result: IncomeResult,
  successStatus = 200,
): Response {
  if (!result.ok) {
    return apiError(STATUS_BY_CODE[result.code], result.code);
  }

  return NextResponse.json({ id: result.id }, { status: successStatus });
}
