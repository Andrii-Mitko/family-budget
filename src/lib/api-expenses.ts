import "server-only";
import { NextResponse } from "next/server";
import { apiError } from "@/lib/api";
import type { ExpenseErrorCode, ExpenseResult } from "@/services/expenses";

const STATUS_BY_CODE: Record<ExpenseErrorCode, number> = {
  futureDate: 400,
  closed: 403,
  ownerOnly: 403,
  notAuthor: 403,
  categoryNotFound: 404,
  expenseNotFound: 404,
};

// Спільна відповідь для POST/PATCH/DELETE витрат: { id } або { code }
export function expenseResponse(
  result: ExpenseResult,
  successStatus = 200,
): Response {
  if (!result.ok) {
    return apiError(STATUS_BY_CODE[result.code], result.code);
  }

  return NextResponse.json({ id: result.id }, { status: successStatus });
}
