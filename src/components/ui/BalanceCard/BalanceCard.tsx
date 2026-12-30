import { useId, type ReactNode } from "react";
import { formatCurrency } from "@/lib/format";
import styles from "./BalanceCard.module.css";

type BalanceCardProps = {
  label: string;
  amount: number;
  description?: string;
  // Рядок унизу, наприклад норма на завтра
  note?: string;
  // Смужка з підписами під її краями; value: 1 — заповнена вся
  progress?: { value: number; color: string; start: string; end: string };
  // Тег для Intl: uk-UA або en-US
  locale?: string;
  // Слот для кнопки перемикання вигляду
  action?: ReactNode;
};

export default function BalanceCard({
  label,
  amount,
  description,
  note,
  progress,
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

        {progress && (
          <div className={styles.progress}>
            <div className={styles.track} aria-hidden="true">
              <div
                className={styles.fill}
                style={{
                  width: `${Math.min(progress.value, 1) * 100}%`,
                  backgroundColor: progress.color,
                }}
              />
            </div>

            <p className={styles.captions}>
              <span>{progress.start}</span> <span>{progress.end}</span>
            </p>
          </div>
        )}

        {description && <p className={styles.description}>{description}</p>}

        {note && <p className={styles.note}>{note}</p>}
      </div>

      {action && <div className={styles.action}>{action}</div>}

      <span className={styles.decoration} aria-hidden="true" />
    </section>
  );
}
