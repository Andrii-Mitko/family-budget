import { NextResponse } from "next/server";
import type { z } from "zod";
import { getTranslations } from "next-intl/server";
import { getApiLocale, withApi } from "@/lib/api";
import type { monthExpensesSchema } from "@/lib/api-schema";
import { getMonthExpensesData } from "@/lib/data/month-expenses";
import { getEditWindow } from "@/lib/edit-window";
import { getTodayIso } from "@/lib/format";
import { canManageAdmins } from "@/lib/permissions";
import { parseMonthParam } from "@/lib/period";
import { requireApiUser } from "@/lib/session";

type ReadOnlyReason = "closed" | "ownerOnly" | null;

// Витрати за місяць по днях: /api/v1/expenses/month?m=2026-12
export const GET = withApi(async (request: Request) => {
  const user = await requireApiUser();
  const { locale, intlLocale } = getApiLocale(request);
  const t = await getTranslations({ locale, namespace: "month" });

  const today = getTodayIso();
  const month = parseMonthParam(
    new URL(request.url).searchParams.get("m") ?? undefined,
    today,
  );

  const data = await getMonthExpensesData(user, {
    locale: intlLocale,
    uncategorizedLabel: t("uncategorized"),
    month,
  });

  // Код замість тексту: мобілка сама покаже підказку своєю мовою
  const editWindow = getEditWindow(`${month}-01`, today);
  const readOnly: ReadOnlyReason =
    editWindow === "closed"
      ? "closed"
      : editWindow === "previous" && !canManageAdmins(user.role)
        ? "ownerOnly"
        : null;

  return NextResponse.json({ ...data, month, readOnly } satisfies z.infer<
    typeof monthExpensesSchema
  >);
});
