import type { ReactNode } from "react";
import styles from "./ExpenseRow.module.css";

type ExpenseRowProps = {
  title: string;
  // Другий рядок: час, автор, коментар
  meta: string;
  // Уже відформатована сума
  amount: string;
  // Перевитрата: сума червоним
  negative?: boolean;
  // Кнопки редагування й видалення
  actions?: ReactNode;
};

// Рядок витрати чи доходу як у застосунку: назва й деталі ліворуч, сума праворуч
export default function ExpenseRow({
  title,
  meta,
  amount,
  negative = false,
  actions,
}: ExpenseRowProps) {
  return (
    <li className={styles.row}>
      <div className={styles.info}>
        <span className={styles.title}>{title}</span>
        <span className={styles.meta}>{meta}</span>
      </div>

      <span
        className={
          negative ? `${styles.amount} ${styles.negative}` : styles.amount
        }
      >
        {amount}
      </span>

      {actions && <div className={styles.actions}>{actions}</div>}
    </li>
  );
}
