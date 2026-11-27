import { formatCurrency } from "@/lib/format";
import type { MonthDay } from "@/lib/data/month-expenses";
import styles from "./DayGroup.module.css";

type DayGroupProps = {
  day: MonthDay;
  // Тег для Intl: uk-UA або en-US
  locale: string;
};

export default function DayGroup({ day, locale }: DayGroupProps) {
  return (
    <section className={styles.group}>
      <header className={styles.header}>
        <h2 className={styles.date}>{day.label}</h2>
        <span className={styles.total}>
          {formatCurrency(day.total, locale)}
        </span>
      </header>

      <ul className={styles.list}>
        {day.expenses.map((expense) => (
          <li key={expense.id} className={styles.row}>
            <span className={styles.time}>{expense.time}</span>
            <span className={styles.amount}>
              {formatCurrency(expense.amount, locale)}
            </span>
            <span className={styles.category}>{expense.categoryName}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
