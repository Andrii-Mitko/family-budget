import { formatCurrency } from "@/lib/format";
import type { MonthDay } from "@/lib/data/month-expenses";
import styles from "./DayGroup.module.css";

type DayGroupProps = {
  day: MonthDay;
};

export default function DayGroup({ day }: DayGroupProps) {
  return (
    <section className={styles.group}>
      <header className={styles.header}>
        <h2 className={styles.date}>{day.label}</h2>
        <span className={styles.total}>{formatCurrency(day.total)}</span>
      </header>

      <ul className={styles.list}>
        {day.expenses.map((expense) => (
          <li key={expense.id} className={styles.row}>
            <span className={styles.time}>{expense.time}</span>
            <span className={styles.amount}>
              {formatCurrency(expense.amount)}
            </span>
            <span className={styles.category}>{expense.categoryName}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
