import Link from "next/link";
import { getTranslations } from "next-intl/server";
import FacetFilter, {
  type Facet,
} from "@/components/statistics/FacetFilter/FacetFilter";
import HiddenParams from "@/components/statistics/HiddenParams/HiddenParams";
import Button from "@/components/ui/Button/Button";
import Field from "@/components/ui/Field/Field";
import type { FilterGroup, ItemOption } from "@/lib/data/statistics";
import type { ParamList } from "@/lib/statistics-params";
import type { StatisticsQuery } from "@/lib/validations/statistics";
import styles from "./StatisticsFilters.module.css";

type StatisticsFiltersProps = {
  query: StatisticsQuery;
  groups: FilterGroup[];
  fixedOptions: ItemOption[];
  // Параметри доходів, щоб не втратити їх при відправці форми
  hiddenParams: ParamList;
  resetHref: string;
};

export default async function StatisticsFilters({
  query,
  groups,
  fixedOptions,
  hiddenParams,
  resetHref,
}: StatisticsFiltersProps) {
  const t = await getTranslations("statistics.filters");

  const facets: Facet[] = groups.map((group) => ({
    id: group.id,
    title: group.isHidden ? `${group.name} ${t("hiddenGroup")}` : group.name,
    allName: "group",
    allValue: group.id,
    itemName: "category",
    items: group.categories.map((category) => ({
      id: category.id,
      label: category.isHidden
        ? `${category.name} ${t("hiddenCategory")}`
        : category.name,
    })),
    initialAll: query.groupIds.includes(group.id),
    initialIds: query.categoryIds.filter((id) =>
      group.categories.some((category) => category.id === id),
    ),
  }));

  if (fixedOptions.length > 0) {
    facets.push({
      id: "fixed",
      title: t("fixed"),
      allName: "fixedAll",
      allValue: "1",
      itemName: "fixed",
      items: fixedOptions.map((item) => ({ id: item.id, label: item.title })),
      initialAll: query.includeFixed,
      initialIds: query.fixedIds,
    });
  }

  return (
    <form method="get" className={styles.form}>
      <HiddenParams params={hiddenParams} />

      <div className={styles.dates}>
        <Field
          label={t("from")}
          name="from"
          type="date"
          defaultValue={query.from}
        />
        <Field label={t("to")} name="to" type="date" defaultValue={query.to} />
      </div>

      {facets.length > 0 && (
        <div>
          <p className={styles.hint}>{t("hint")}</p>

          <FacetFilter facets={facets} />
        </div>
      )}

      <div className={styles.actions}>
        <Button type="submit" variant="primary">
          {t("show")}
        </Button>

        <Link href={resetHref} className={styles.reset}>
          {t("reset")}
        </Link>
      </div>
    </form>
  );
}
