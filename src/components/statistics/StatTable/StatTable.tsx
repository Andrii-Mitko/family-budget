import type { CSSProperties } from "react";
import type { StatRow } from "@/lib/data/statistics";
import { formatCurrency } from "@/lib/format";
import styles from "./StatTable.module.css";

type StatTableProps = {
  rows: StatRow[];
  total: number;
  labelHeader: string;
};

export default function StatTable({
  rows,
  total,
  labelHeader,
}: StatTableProps) {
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
              Сума
            </th>
          </tr>
        </thead>

        <tbody>
          {rows.map((row) => {
            const percent =
              total > 0 ? Math.round((row.amount / total) * 100) : 0;
            const width = maxAmount > 0 ? (row.amount / maxAmount) * 100 : 0;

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
                  {formatCurrency(row.amount)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
