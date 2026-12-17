import { ChevronDown } from "lucide-react";
import styles from "./BreakdownList.module.css";

export type BreakdownRow = {
  id: string;
  label: string;
  amount: number;
  color: string;
  // Категорії розділу: якщо є, рядок розгортається
  children?: { id: string; label: string; amount: number }[];
  // Зміна до попереднього періоду: «▲ 12 %»
  change?: { text: string; label: string; tone: "good" | "bad" | "neutral" };
};

type BreakdownListProps = {
  rows: BreakdownRow[];
  total: number;
  formatAmount: (amount: number) => string;
};

const percent = (amount: number, total: number): number =>
  total > 0 ? Math.round((amount / total) * 100) : 0;

// Смуга з частками й список: колір як у смузі, сума, відсоток;
// розділ розгортається в категорії
export default function BreakdownList({
  rows,
  total,
  formatAmount,
}: BreakdownListProps) {
  const max = Math.max(...rows.map((row) => row.amount), 0);
  const visible = rows.filter((row) => row.amount > 0);

  const head = (row: BreakdownRow, hasChildren: boolean) => (
    <>
      <span className={styles.line}>
        <span
          className={styles.dot}
          style={{ backgroundColor: row.color }}
          aria-hidden="true"
        />
        <span className={styles.label}>{row.label}</span>
        {row.change && (
          <span
            className={`${styles.change} ${styles[row.change.tone]}`}
            aria-label={row.change.label}
          >
            {row.change.text}
          </span>
        )}
        <span className={styles.amount}>{formatAmount(row.amount)}</span>
      </span>
      <span className={styles.line}>
        <span className={styles.track} aria-hidden="true">
          <span
            className={styles.fill}
            style={{
              width: `${max > 0 ? (row.amount / max) * 100 : 0}%`,
              backgroundColor: row.color,
            }}
          />
        </span>
        <span className={styles.percent}>{percent(row.amount, total)} %</span>
        {hasChildren && (
          <ChevronDown
            size={16}
            className={styles.chevron}
            aria-hidden="true"
          />
        )}
      </span>
    </>
  );

  return (
    <div className={styles.wrapper}>
      {visible.length > 0 && (
        <div className={styles.bar} aria-hidden="true">
          {visible.map((row) => (
            <span
              key={row.id}
              style={{ flexGrow: row.amount, backgroundColor: row.color }}
            />
          ))}
        </div>
      )}

      <ul className={styles.list}>
        {rows.map((row) => {
          const children = row.children ?? [];

          return (
            <li key={row.id} className={styles.item}>
              {children.length > 0 ? (
                <details className={styles.details}>
                  <summary className={styles.row}>{head(row, true)}</summary>

                  <ul className={styles.children}>
                    {children.map((child) => (
                      <li key={child.id} className={styles.child}>
                        <span className={styles.childLabel}>{child.label}</span>
                        <span className={styles.childAmount}>
                          {formatAmount(child.amount)}
                        </span>
                        <span className={styles.childPercent}>
                          {percent(child.amount, row.amount)} %
                        </span>
                      </li>
                    ))}
                  </ul>
                </details>
              ) : (
                <div className={styles.row}>{head(row, false)}</div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
