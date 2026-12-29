import { NextResponse } from "next/server";
import type { z } from "zod";
import { apiError, getApiLocale, withApi } from "@/lib/api";
import { getIncomeSchema, incomeResponse } from "@/lib/api-income";
import type { incomeOverviewSchema } from "@/lib/api-schema";
import { getIncomeOverview } from "@/lib/data/income";
import { getTodayIso } from "@/lib/format";
import { parseMonthParam } from "@/lib/period";
import { requireApiUser } from "@/lib/session";
import { createIncome } from "@/services/income";
import { translateFieldErrors } from "@/lib/field-errors";

// Доходи поточного періоду або місяця ?m=2026-11; мобілка сама групує їх по днях
export const GET = withApi(async (request: Request) => {
  const user = await requireApiUser();
  const month = new URL(request.url).searchParams.get("m");
  const overview = await getIncomeOverview(user, {
    month: month ? parseMonthParam(month, getTodayIso()) : undefined,
    locale: getApiLocale(request).locale,
  });

  return NextResponse.json(
    overview satisfies z.infer<typeof incomeOverviewSchema>,
  );
});

// Додати дохід: { title, amount, date?, comment? }
export const POST = withApi(async (request: Request) => {
  const user = await requireApiUser();
  const schema = await getIncomeSchema(getApiLocale(request));
  const body: unknown = await request.json().catch(() => null);

  // Без дати дохід іде на "сьогодні" за київським часом, як і витрати
  const parsed = schema.safeParse(
    body && typeof body === "object" && !("date" in body)
      ? { ...body, date: getTodayIso() }
      : body,
  );

  if (!parsed.success) {
    return apiError(
      400,
      "validation",
      await translateFieldErrors(parsed.error, getApiLocale(request).locale),
    );
  }

  return incomeResponse(await createIncome(user, parsed.data), 201);
});
