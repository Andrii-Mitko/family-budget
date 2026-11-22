import { formatCurrency } from "@/lib/format";
import styles from "./BalanceCard.module.css";

type BalanceCardProps = {
  label: string;
  amount: number;
  description: string;
};

export default function BalanceCard({
  label,
  amount,
  description,
}: BalanceCardProps) {
  const isNegative = amount < 0;

  return (
    <section
      className={`${styles.balance} ${isNegative ? styles.negative : ""}`}
      aria-labelledby="balance-title"
    >
      <div className={styles.content}>
        <p className={styles.label} id="balance-title">
          {label}
        </p>

        <p className={styles.amount}>{formatCurrency(amount)}</p>

        <p className={styles.description}>{description}</p>
      </div>

      <span className={styles.decoration} aria-hidden="true" />
    </section>
  );
}
