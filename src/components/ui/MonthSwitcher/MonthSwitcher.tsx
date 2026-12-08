import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import { shiftMonth } from "@/lib/period";
import styles from "./MonthSwitcher.module.css";

type MonthSwitcherProps = {
  // Сторінка, наприклад "/month"
  basePath: string;
  // YYYY-MM
  month: string;
  currentMonth: string;
  label: string;
  labels: {
    prevMonth: string;
    nextMonth: string;
    prevYear: string;
    nextYear: string;
    currentMonth: string;
  };
};

export default function MonthSwitcher({
  basePath,
  month,
  currentMonth,
  label,
  labels,
}: MonthSwitcherProps) {
  // Поточний місяць без параметра, щоб посилання було коротким
  const href = (target: string): string =>
    target === currentMonth ? basePath : `${basePath}?m=${target}`;

  const isCurrent = month === currentMonth;
  const nextYear = shiftMonth(month, 12);

  const arrow = (target: string | null, text: string, icon: React.ReactNode) =>
    target ? (
      <Link href={href(target)} className={styles.arrow} aria-label={text}>
        {icon}
      </Link>
    ) : (
      <span className={styles.arrow} aria-disabled="true">
        {icon}
      </span>
    );

  return (
    <nav className={styles.switcher} aria-label={label}>
      <div className={styles.row}>
        {arrow(
          shiftMonth(month, -12),
          labels.prevYear,
          <ChevronsLeft size={18} aria-hidden="true" />,
        )}
        {arrow(
          shiftMonth(month, -1),
          labels.prevMonth,
          <ChevronLeft size={18} aria-hidden="true" />,
        )}

        <span className={styles.label} aria-current="date">
          {label}
        </span>

        {arrow(
          isCurrent ? null : shiftMonth(month, 1),
          labels.nextMonth,
          <ChevronRight size={18} aria-hidden="true" />,
        )}
        {/* Рік уперед, але не далі за поточний місяць */}
        {arrow(
          isCurrent ? null : nextYear > currentMonth ? currentMonth : nextYear,
          labels.nextYear,
          <ChevronsRight size={18} aria-hidden="true" />,
        )}
      </div>

      {!isCurrent && (
        <Link href={basePath} className={styles.current}>
          {labels.currentMonth}
        </Link>
      )}
    </nav>
  );
}
