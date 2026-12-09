import { NextResponse } from "next/server";
import { getTranslations } from "next-intl/server";
import { getApiLocale, withApi } from "@/lib/api";
import { getExpensesPageData } from "@/lib/data/expenses";
import { requireApiUser } from "@/lib/session";

// Екран "Додати витрати": категорії для вибору й сьогоднішні витрати
export const GET = withApi(async (request: Request) => {
  const user = await requireApiUser();
  const { locale, intlLocale } = getApiLocale(request);
  const t = await getTranslations({ locale, namespace: "expenses" });

  const data = await getExpensesPageData(user, {
    locale: intlLocale,
    uncategorizedLabel: t("uncategorized"),
  });

  return NextResponse.json(data);
});
