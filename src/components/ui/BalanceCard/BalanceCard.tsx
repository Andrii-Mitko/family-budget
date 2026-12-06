import { useId, type ReactNode } from "react";
import { formatCurrency } from "@/lib/format";
import styles from "./BalanceCard.module.css";

type BalanceCardProps = {
  label: string;
  amount: number;
  description: string;
  // Тег для Intl: uk-UA або en-US
  locale?: string;
  // Слот для кнопки перемикання вигляду
  action?: ReactNode;
};

export default function BalanceCard({
  label,
  amount,
  description,
  locale,
  action,
}: BalanceCardProps) {
  // Унікальний id, бо на сторінці може бути кілька карток
  const titleId = useId();
  const isNegative = Math.round(amount * 100) < 0;

  return (
    <section
      className={
        isNegative ? `${styles.balance} ${styles.negative}` : styles.balance
      }
      aria-labelledby={titleId}
    >
      <div className={styles.content}>
        <p className={styles.label} id={titleId}>
          {label}
        </p>

        <p className={styles.amount}>{formatCurrency(amount, locale)}</p>

        <p className={styles.description}>{description}</p>
      </div>

      {action && <div className={styles.action}>{action}</div>}

      <span className={styles.decoration} aria-hidden="true" />
    </section>
  );
}
