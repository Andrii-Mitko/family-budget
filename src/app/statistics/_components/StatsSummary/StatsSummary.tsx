import styles from "./StatsSummary.module.css";

type StatsSummaryProps = {
  tone: "expense" | "income";
  // "Витрачено" або "Отримано", з позначкою фільтра
  label: string;
  total: string;
  // "01.10.2026 – 31.12.2026 · 42 записи"
  meta: string;
  average?: string;
  // «▲ 12 % до попереднього періоду»; tone — добре це чи погано
  comparison?: {
    badge?: string;
    text: string;
    tone: "good" | "bad" | "neutral";
  };
  // Без фільтрів: друга сторона й залишок чи перевитрата
  balance?: {
    otherLabel: string;
    otherAmount: string;
    label: string;
    amount: string;
    isPositive: boolean;
  };
};

// Підсумок періоду як у застосунку: велика сума, діапазон, середнє, залишок
export default function StatsSummary({
  tone,
  label,
  total,
  meta,
  average,
  comparison,
  balance,
}: StatsSummaryProps) {
  return (
    <section className={`${styles.summary} ${styles[tone]}`}>
      <p className={styles.label}>{label}</p>
      <p className={styles.total}>{total}</p>
      <p className={styles.meta}>{meta}</p>
      {average && <p className={styles.average}>{average}</p>}

      {comparison && (
        <p className={styles.comparison}>
          {comparison.badge && (
            <span className={`${styles.badge} ${styles[comparison.tone]}`}>
              {comparison.badge}
            </span>
          )}
          <span className={styles.compareText}>{comparison.text}</span>
        </p>
      )}

      {balance && (
        <div className={styles.balance}>
          <div className={styles.balanceItem}>
            <span className={styles.balanceLabel}>{balance.otherLabel}</span>
            <span className={styles.balanceValue}>{balance.otherAmount}</span>
          </div>
          <div className={styles.balanceItem}>
            <span className={styles.balanceLabel}>{balance.label}</span>
            <span
              className={`${styles.balanceValue} ${
                balance.isPositive ? styles.positive : styles.negative
              }`}
            >
              {balance.amount}
            </span>
          </div>
        </div>
      )}
    </section>
  );
}
