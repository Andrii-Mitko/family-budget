import type { ReactNode } from "react";
import Disclosure from "@/components/ui/Disclosure/Disclosure";
import { formatCurrency } from "@/lib/format";
import styles from "./StatisticsZone.module.css";

type StatisticsZoneProps = {
  title: string;
  icon: string;
  tone: "expense" | "income";
  total: number;
  period: string;
  count: number;
  filterTitle: string;
  filter: ReactNode;
  emptyText: string;
  children: ReactNode;
};

export default function StatisticsZone({
  title,
  icon,
  tone,
  total,
  period,
  count,
  filterTitle,
  filter,
  emptyText,
  children,
}: StatisticsZoneProps) {
  return (
    <section className={`${styles.zone} ${styles[tone]}`} aria-label={title}>
      <header className={styles.header}>
        <h2 className={styles.title}>
          <span aria-hidden="true">{icon}</span>
          {title}
        </h2>

        <p className={styles.amount}>{formatCurrency(total)}</p>

        <p className={styles.meta}>
          {period} · записів: {count}
        </p>
      </header>

      <div className={styles.filter}>
        <Disclosure summary={filterTitle}>{filter}</Disclosure>
      </div>

      <div className={styles.body}>
        {count === 0 ? <p className={styles.empty}>{emptyText}</p> : children}
      </div>
    </section>
  );
}
