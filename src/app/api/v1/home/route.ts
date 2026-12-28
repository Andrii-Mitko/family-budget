import { NextResponse } from "next/server";
import type { z } from "zod";
import { withApi } from "@/lib/api";
import type { homeSchema } from "@/lib/api-schema";
import { getBudgetOverview } from "@/lib/data/budget";
import { getPendingCount } from "@/lib/data/members";
import { closePastPeriods } from "@/lib/period-history";
import { requireApiUser } from "@/lib/session";

// Головний екран: ліміт на сьогодні, залишок до кінця періоду й кількість заявок
export const GET = withApi(async () => {
  const user = await requireApiUser();

  // Як і на вебі: спершу закриваємо минулі періоди, щоб перенос залишку був актуальним
  await closePastPeriods(user.familyId);

  const [overview, pendingCount] = await Promise.all([
    getBudgetOverview(user.familyId),
    getPendingCount(user),
  ]);

  return NextResponse.json({ overview, pendingCount } satisfies z.infer<
    typeof homeSchema
  >);
});
