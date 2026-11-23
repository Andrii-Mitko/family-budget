import type { CSSProperties } from "react";
import type { StatRow } from "@/lib/data/statistics";
import { CHART_COLORS, OTHER_COLOR } from "@/lib/chart-colors";
import { formatCurrency } from "@/lib/format";
import styles from "./BreakdownChart.module.css";

type BreakdownChartProps = {
  title: string;
  rows: StatRow[];
};

type Segment = StatRow & { color: string };

// Рядки вже відсортовано за сумою: перші за кольорами палітри, решта в «Інші»
function buildSegments(rows: StatRow[]): Segment[] {
  const visible = rows.filter((row) => row.amount > 0);
  const main = visible
    .slice(0, CHART_COLORS.length)
    .map((row, index) => ({ ...row, color: CHART_COLORS[index] }));
  const rest = visible.slice(CHART_COLORS.length);

  if (rest.length === 0) {
    return main;
  }

  return [
    ...main,
    {
      id: "other",
      label: "Інші",
      amount: rest.reduce((sum, row) => sum + row.amount, 0),
      color: OTHER_COLOR,
    },
  ];
}

const formatPercent = (value: number): string =>
  value > 0 && value < 1 ? "<1%" : `${Math.round(value)}%`;

export default function BreakdownChart({ title, rows }: BreakdownChartProps) {
  const segments = buildSegments(rows);
  const sum = segments.reduce((total, segment) => total + segment.amount, 0);

  if (sum <= 0) {
    return null;
  }

  return (
    <div className={styles.block}>
      <h3 className={styles.title}>{title}</h3>

      <div className={styles.stack} aria-hidden="true">
        {segments.map((segment) => (
          <span
            key={segment.id}
            className={styles.segment}
            style={
              {
                "--color": segment.color,
                flexGrow: segment.amount,
              } as CSSProperties
            }
          />
        ))}
      </div>

      <ul className={styles.legend}>
        {segments.map((segment) => (
          <li
            key={segment.id}
            className={styles.row}
            style={{ "--color": segment.color } as CSSProperties}
          >
            <span className={styles.dot} aria-hidden="true" />

            <span className={styles.name}>
              {segment.label}
              <span className={styles.percent}>
                {segment.meta ? `${segment.meta} · ` : ""}
                {formatPercent((segment.amount / sum) * 100)}
              </span>
            </span>

            <span className={styles.amount}>
              {formatCurrency(segment.amount)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
