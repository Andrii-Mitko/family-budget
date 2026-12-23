import styles from "./AmountField.module.css";

type AmountFieldProps = {
  label: string;
  defaultValue?: string;
  error?: string;
  autoFocus?: boolean;
};

// Велике поле суми як у застосунку: рамка видна, підказка "0 ₴" зникає при фокусі
export default function AmountField({
  label,
  defaultValue,
  error,
  autoFocus = false,
}: AmountFieldProps) {
  return (
    <div className={styles.field}>
      <label className={styles.box}>
        <span className={styles.label}>{label}</span>
        <input
          className={styles.input}
          name="amount"
          type="number"
          inputMode="decimal"
          step="0.01"
          min="0.01"
          placeholder="0 ₴"
          defaultValue={defaultValue}
          autoFocus={autoFocus}
          aria-invalid={error ? true : undefined}
          required
        />
      </label>

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
