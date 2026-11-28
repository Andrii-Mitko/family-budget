import Link from "next/link";
import { getTranslations } from "next-intl/server";
import FacetFilter from "@/components/statistics/FacetFilter/FacetFilter";
import HiddenParams from "@/components/statistics/HiddenParams/HiddenParams";
import styles from "@/components/statistics/StatisticsFilters/StatisticsFilters.module.css";
import Button from "@/components/ui/Button/Button";
import Field from "@/components/ui/Field/Field";
import type { ItemOption } from "@/lib/data/statistics";
import type { ParamList } from "@/lib/statistics-params";
import type { IncomeQuery } from "@/lib/validations/statistics";

type IncomeFiltersProps = {
  query: IncomeQuery;
  options: ItemOption[];
  // Параметри витрат, щоб не втратити їх при відправці форми
  hiddenParams: ParamList;
  resetHref: string;
};

export default async function IncomeFilters({
  query,
  options,
  hiddenParams,
  resetHref,
}: IncomeFiltersProps) {
  const t = await getTranslations("statistics.filters");

  return (
    <form method="get" className={styles.form}>
      <HiddenParams params={hiddenParams} />

      <div className={styles.dates}>
        <Field
          label={t("from")}
          name="ifrom"
          type="date"
          defaultValue={query.from}
        />
        <Field label={t("to")} name="ito" type="date" defaultValue={query.to} />
      </div>

      {options.length > 0 && (
        <div>
          <p className={styles.hint}>{t("incomeHint")}</p>

          <FacetFilter
            facets={[
              {
                id: "income",
                title: t("incomeItems"),
                itemName: "income",
                items: options.map((item) => ({
                  id: item.id,
                  label: item.title,
                })),
                initialAll: false,
                initialIds: query.itemIds,
                defaultOpen: true,
              },
            ]}
          />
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
