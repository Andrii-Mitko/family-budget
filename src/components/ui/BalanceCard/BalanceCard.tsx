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
  return (
    <section className={styles.balance} aria-labelledby="balance-title">
      <p className={styles.label} id="balance-title">
        {label}
      </p>

      <p
        className={
          amount < 0 ? `${styles.amount} ${styles.negative}` : styles.amount
        }
      >
        {formatCurrency(amount)}
      </p>

      <p className={styles.description}>{description}</p>
    </section>
  );
}
