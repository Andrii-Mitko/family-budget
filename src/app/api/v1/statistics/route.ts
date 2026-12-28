import { NextResponse } from "next/server";
import type { z } from "zod";
import { getApiLocale, withApi } from "@/lib/api";
import type { statisticsSchema } from "@/lib/api-schema";
import { averagePerMonth } from "@/lib/budget";
import { getStatistics } from "@/lib/data/statistics";
import { requireApiUser } from "@/lib/session";
import type { RawParams } from "@/lib/validations/statistics";

// Параметри ті самі, що в адресі сторінки /statistics:
// витрати — from, to, group, category, fixedAll, fixed; доходи — ifrom, ito, income
function toRawParams(searchParams: URLSearchParams): RawParams {
  const result: RawParams = {};

  for (const key of new Set(searchParams.keys())) {
    const values = searchParams.getAll(key);
    result[key] = values.length > 1 ? values : values[0];
  }

  return result;
}

// Статистика витрат і доходів; середнє за місяць null, якщо період коротший за місяць
export const GET = withApi(async (request: Request) => {
  const user = await requireApiUser();
  const { searchParams } = new URL(request.url);
  const { locale } = getApiLocale(request);
  const { expenses, income } = await getStatistics(
    user.familyId,
    toRawParams(searchParams),
    locale,
  );

  return NextResponse.json({
    expenses: {
      ...expenses,
      averagePerMonth:
        averagePerMonth(
          expenses.total,
          expenses.query.from,
          expenses.query.to,
        ) ?? null,
    },
    income: {
      ...income,
      averagePerMonth:
        averagePerMonth(income.total, income.query.from, income.query.to) ??
        null,
    },
  } satisfies z.infer<typeof statisticsSchema>);
});
