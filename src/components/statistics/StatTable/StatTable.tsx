import type { CSSProperties } from "react";
import { getTranslations } from "next-intl/server";
import { averagePerMonth } from "@/lib/budget";
import type { StatRow } from "@/lib/data/statistics";
import { formatCurrency } from "@/lib/format";
import { getIntlLocale } from "@/i18n/server";
import styles from "./StatTable.module.css";

type StatTableProps = {
  rows: StatRow[];
  total: number;
  labelHeader: string;
  // Період фільтра, потрібен для середнього на місяць
  from: string;
  to: string;
};

export default async function StatTable({
  rows,
  total,
  labelHeader,
  from,
  to,
}: StatTableProps) {
  const [t, locale] = await Promise.all([
    getTranslations("statistics"),
    getIntlLocale(),
  ]);

  const maxAmount = Math.max(...rows.map((row) => row.amount), 0);

  return (
    <div className={styles.wrapper}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col" className={styles.head}>
              {labelHeader}
            </th>
            <th scope="col" className={`${styles.head} ${styles.right}`}>
              {t("amount")}
            </th>
          </tr>
        </thead>

        <tbody>
          {rows.map((row) => {
            const percent =
              total > 0 ? Math.round((row.amount / total) * 100) : 0;
            const width = maxAmount > 0 ? (row.amount / maxAmount) * 100 : 0;
            const average = averagePerMonth(row.amount, from, to);

            return (
              <tr key={row.id}>
                <td className={styles.cell}>
                  <span className={styles.label}>{row.label}</span>

                  <span className={styles.meta}>
                    {row.meta ? `${row.meta} · ` : ""}
                    {percent}%
                  </span>

                  <span
                    className={styles.bar}
                    style={{ "--width": `${width}%` } as CSSProperties}
                    aria-hidden="true"
                  />
                </td>

                <td
                  className={`${styles.cell} ${styles.right} ${styles.amount}`}
                >
                  {formatCurrency(row.amount, locale)}

                  {average !== undefined && (
                    <span className={styles.perMonth}>
                      {t("perMonthValue", {
                        amount: formatCurrency(average, locale),
                      })}
                    </span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
