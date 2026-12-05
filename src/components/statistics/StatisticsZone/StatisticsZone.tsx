import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import Disclosure from "@/components/ui/Disclosure/Disclosure";
import { formatCurrency } from "@/lib/format";
import styles from "./StatisticsZone.module.css";

type StatisticsZoneProps = {
  id: string;
  title: string;
  icon: string;
  tone: "expense" | "income";
  total: number;
  // Середнє за місяць у вибраному періоді, не задано для періоду коротшого за місяць
  averagePerMonth?: number;
  period: string;
  count: number;
  filterTitle: string;
  // Короткий діапазон дат, наприклад "01.11–30.11"
  filterRange: string;
  // Кількість обраних розділів, категорій і статей
  activeFilters: number;
  filter: ReactNode;
  emptyText: string;
  children: ReactNode;
};

export default async function StatisticsZone({
  id,
  title,
  icon,
  tone,
  total,
  averagePerMonth,
  period,
  count,
  filterTitle,
  filterRange,
  activeFilters,
  filter,
  emptyText,
  children,
}: StatisticsZoneProps) {
  const t = await getTranslations("statistics.filters");
  const ts = await getTranslations("statistics");

  const summary = (
    <span className={styles.filterSummary}>
      <span>{filterTitle}</span>

      <span className={styles.filterMeta} data-active={activeFilters > 0}>
        {filterRange} ·{" "}
        {activeFilters > 0
          ? t("activeCount", { count: activeFilters })
          : t("noActive")}
      </span>
    </span>
  );

  return (
    <section
      id={id}
      className={`${styles.zone} ${styles[tone]}`}
      aria-label={title}
    >
      <header className={styles.header}>
        <h2 className={styles.title}>
          <span aria-hidden="true">{icon}</span>
          {title}
        </h2>

        <p className={styles.amount}>{formatCurrency(total)}</p>

        {averagePerMonth !== undefined && (
          <p className={styles.average}>
            {ts("averagePerMonth")}:{" "}
            <strong>{formatCurrency(averagePerMonth)}</strong>
          </p>
        )}

        <p className={styles.meta}>
          {period} · записів: {count}
        </p>
      </header>

      <div className={styles.filter}>
        <Disclosure summary={summary}>{filter}</Disclosure>
      </div>

      <div className={styles.body}>
        {count === 0 ? <p className={styles.empty}>{emptyText}</p> : children}
      </div>
    </section>
  );
}
