"use client";

import { useState } from "react";
import styles from "./MonthColumns.module.css";

export type MonthColumn = {
  // YYYY-MM
  id: string;
  // "Грудень 2026" — над графіком, "гру" — під стовпчиком
  label: string;
  short: string;
  amount: number;
  amountText: string;
  // Пояснення, наприклад скільки з суми — постійні витрати
  meta?: string;
};

type MonthColumnsProps = {
  columns: MonthColumn[];
  tone: "expense" | "income";
  // "Лінія — середнє за місяць: …"
  legend: string;
};

// Стовпчики по місяцях; натисніть на стовпчик, щоб побачити точну суму
export default function MonthColumns({
  columns,
  tone,
  legend,
}: MonthColumnsProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const max = Math.max(...columns.map((column) => column.amount), 0);
  const average =
    columns.length > 0
      ? columns.reduce((sum, column) => sum + column.amount, 0) / columns.length
      : 0;
  // Без вибору показуємо останній місяць
  const selected =
    columns.find((column) => column.id === selectedId) ?? columns.at(-1);

  return (
    <div className={`${styles.wrapper} ${styles[tone]}`}>
      {selected && (
        <div className={styles.header} aria-live="polite">
          <span className={styles.headerLabel}>{selected.label}</span>
          <span className={styles.headerAmount}>{selected.amountText}</span>
          {selected.meta && (
            <span className={styles.meta}>{selected.meta}</span>
          )}
        </div>
      )}

      <div className={styles.chart}>
        {max > 0 && (
          <span
            className={styles.average}
            style={{ bottom: `${(average / max) * 100}%` }}
            aria-hidden="true"
          />
        )}

        {columns.map((column) => (
          <button
            key={column.id}
            type="button"
            className={styles.column}
            aria-label={`${column.label}: ${column.amountText}`}
            aria-pressed={column.id === selected?.id}
            onClick={() => setSelectedId(column.id)}
          >
            <span
              className={styles.bar}
              style={{
                height: `${max > 0 ? (column.amount / max) * 100 : 0}%`,
              }}
            />
          </button>
        ))}
      </div>

      <div className={styles.labels} aria-hidden="true">
        {columns.map((column) => (
          <span
            key={column.id}
            className={
              column.id === selected?.id
                ? `${styles.monthLabel} ${styles.current}`
                : styles.monthLabel
            }
          >
            {column.short}
          </span>
        ))}
      </div>

      <p className={styles.legend}>{legend}</p>
    </div>
  );
}
