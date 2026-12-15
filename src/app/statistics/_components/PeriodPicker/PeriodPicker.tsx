import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Button from "@/components/ui/Button/Button";
import { shiftMonth } from "@/lib/period";
import {
  formatMonthsLabel,
  getPeriodRange,
  PERIOD_LENGTHS,
  periodParams,
  toHref,
  type ParamList,
  type PeriodLength,
  type PeriodState,
} from "@/lib/statistics-view";
import styles from "./PeriodPicker.module.css";

type PeriodPickerProps = {
  period: PeriodState;
  currentMonth: string;
  // Усе з адреси, крім періоду: вкладка й фільтри
  baseParams: ParamList;
  labels: {
    periods: Record<PeriodLength | "custom", string>;
    previous: string;
    next: string;
    from: string;
    to: string;
    show: string;
    monthNames: string[];
  };
};

// Довжина періоду кнопками, стрілками — назад і вперед у часі, або свої дати
export default function PeriodPicker({
  period,
  currentMonth,
  baseParams,
  labels,
}: PeriodPickerProps) {
  const hrefFor = (next: PeriodState) =>
    toHref([...baseParams, ...periodParams(next)]);
  const endMonth = period.kind === "months" ? period.endMonth : currentMonth;
  const range = getPeriodRange(period);

  const shiftHref = (direction: -1 | 1) =>
    period.kind === "months"
      ? hrefFor({
          ...period,
          endMonth: shiftMonth(period.endMonth, direction * period.months),
        })
      : "";
  const canGoForward =
    period.kind === "months" && period.endMonth < currentMonth;

  return (
    <div className={styles.picker}>
      <div className={styles.chips}>
        {PERIOD_LENGTHS.map((item) => (
          <Link
            key={item.id}
            href={hrefFor({
              kind: "months",
              length: item.id,
              months: item.months,
              endMonth,
            })}
            className={styles.chip}
            aria-current={
              period.kind === "months" && period.length === item.id
                ? "true"
                : undefined
            }
            scroll={false}
          >
            {labels.periods[item.id]}
          </Link>
        ))}
        <Link
          href={hrefFor({ kind: "custom", ...range })}
          className={styles.chip}
          aria-current={period.kind === "custom" ? "true" : undefined}
          scroll={false}
        >
          {labels.periods.custom}
        </Link>
      </div>

      {period.kind === "months" && (
        <div className={styles.stepper}>
          <Link
            href={shiftHref(-1)}
            className={styles.arrow}
            aria-label={labels.previous}
            scroll={false}
          >
            <ChevronLeft size={22} aria-hidden="true" />
          </Link>

          <span className={styles.label}>
            {formatMonthsLabel(
              period.endMonth,
              period.months,
              labels.monthNames,
            )}
          </span>

          {canGoForward ? (
            <Link
              href={shiftHref(1)}
              className={styles.arrow}
              aria-label={labels.next}
              scroll={false}
            >
              <ChevronRight size={22} aria-hidden="true" />
            </Link>
          ) : (
            <span
              className={`${styles.arrow} ${styles.disabled}`}
              aria-hidden="true"
            >
              <ChevronRight size={22} />
            </span>
          )}
        </div>
      )}

      {period.kind === "custom" && (
        <form method="get" action="/statistics" className={styles.dates}>
          {baseParams.map(([name, value]) => (
            <input
              key={`${name}-${value}`}
              type="hidden"
              name={name}
              value={value}
            />
          ))}
          <input type="hidden" name="period" value="custom" />

          <label className={styles.date}>
            <span>{labels.from}</span>
            <input
              type="date"
              name="from"
              defaultValue={period.from}
              className={styles.input}
              required
            />
          </label>

          <label className={styles.date}>
            <span>{labels.to}</span>
            <input
              type="date"
              name="to"
              defaultValue={period.to}
              className={styles.input}
              required
            />
          </label>

          <Button type="submit" size="sm" className={styles.show}>
            {labels.show}
          </Button>
        </form>
      )}
    </div>
  );
}
