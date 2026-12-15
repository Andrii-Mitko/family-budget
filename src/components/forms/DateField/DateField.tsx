import styles from "./DateField.module.css";

type DateFieldProps = {
  label: string;
  // YYYY-MM-DD
  defaultValue: string;
  min?: string;
  max?: string;
  error?: string;
};

// Рядок "Дата ........ 15.12.2026", як поле дати в застосунку
export default function DateField({
  label,
  defaultValue,
  min,
  max,
  error,
}: DateFieldProps) {
  return (
    <div className={styles.field}>
      <label className={styles.row}>
        <span className={styles.label}>{label}</span>
        <input
          className={styles.input}
          name="date"
          type="date"
          defaultValue={defaultValue}
          min={min}
          max={max}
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
