import Link from "next/link";
import { getTranslations } from "next-intl/server";
import FacetFilter from "@/components/statistics/FacetFilter/FacetFilter";
import HiddenParams from "@/components/statistics/HiddenParams/HiddenParams";
import styles from "@/components/statistics/StatisticsFilters/StatisticsFilters.module.css";
import Button from "@/components/ui/Button/Button";
import type { ItemOption } from "@/lib/data/statistics";
import type { ParamList } from "@/lib/statistics-view";
import type { IncomeQuery } from "@/lib/validations/statistics";

type IncomeFiltersProps = {
  query: IncomeQuery;
  // Постійні доходи
  options: ItemOption[];
  // Разові доходи за місяць
  monthOptions: ItemOption[];
  // Вкладка, період і фільтр витрат, щоб відправка форми їх не скидала
  hiddenParams: ParamList;
  resetHref: string;
};

export default async function IncomeFilters({
  query,
  options,
  monthOptions,
  hiddenParams,
  resetHref,
}: IncomeFiltersProps) {
  const t = await getTranslations("statistics.filters");

  const facets = [
    {
      id: "income-fixed",
      title: t("incomeItems"),
      items: options,
    },
    {
      id: "income-month",
      title: t("incomeMonthItems"),
      // Постійні й разові доходи можуть мати спільний id: без повторів
      items: monthOptions.filter(
        (option) => !options.some((item) => item.id === option.id),
      ),
    },
  ]
    .filter((facet) => facet.items.length > 0)
    .map((facet) => ({
      id: facet.id,
      title: facet.title,
      itemName: "income",
      items: facet.items.map((item) => ({ id: item.id, label: item.title })),
      initialAll: false,
      initialIds: query.itemIds,
      defaultOpen: true,
    }));

  return (
    <form method="get" action="/statistics" className={styles.form}>
      <HiddenParams params={hiddenParams} />

      {facets.length > 0 && (
        <div>
          <p className={styles.hint}>{t("incomeHint")}</p>

          <FacetFilter facets={facets} />
        </div>
      )}

      <div className={styles.actions}>
        <Button type="submit">{t("show")}</Button>

        <Link href={resetHref} className={styles.reset}>
          {t("reset")}
        </Link>
      </div>
    </form>
  );
}
