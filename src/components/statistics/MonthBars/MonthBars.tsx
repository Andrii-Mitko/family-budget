import type { CSSProperties } from "react";
import type { StatRow } from "@/lib/data/statistics";
import { formatCurrency } from "@/lib/format";
import styles from "./MonthBars.module.css";

type MonthBarsProps = {
  title: string;
  rows: StatRow[];
};

const compact = new Intl.NumberFormat("uk-UA", {
  notation: "compact",
  maximumFractionDigits: 1,
});

// Ключ YYYY-MM у короткий вигляд ММ.РР
const shortMonth = (key: string): string =>
  `${key.slice(5, 7)}.${key.slice(2, 4)}`;

export default function MonthBars({ title, rows }: MonthBarsProps) {
  const maxAmount = Math.max(...rows.map((row) => row.amount), 0);

  return (
    <div className={styles.block}>
      <h3 className={styles.title}>{title}</h3>

      <div className={styles.scroll}>
        <ul className={styles.list}>
          {rows.map((row) => {
            const height = maxAmount > 0 ? (row.amount / maxAmount) * 100 : 0;

            return (
              <li
                key={row.id}
                className={styles.item}
                title={`${row.label}: ${formatCurrency(row.amount)}`}
              >
                <span className={styles.value}>
                  {row.amount > 0 ? compact.format(row.amount) : "–"}
                </span>

                <span className={styles.track}>
                  <span
                    className={`${styles.bar} ${row.amount === 0 ? styles.zero : ""}`}
                    style={{ "--height": `${height}%` } as CSSProperties}
                  />
                </span>

                <span className={styles.label}>{shortMonth(row.id)}</span>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
