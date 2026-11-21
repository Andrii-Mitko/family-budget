import type { ComponentPropsWithoutRef } from "react";
import styles from "../Field/Field.module.css";

type SelectProps = ComponentPropsWithoutRef<"select"> & {
  label: string;
  error?: string;
};

export default function Select({
  label,
  error,
  id,
  children,
  ...props
}: SelectProps) {
  const selectId = id ?? props.name;
  const errorId = `${selectId}-error`;

  return (
    <div className={styles.field}>
      <label htmlFor={selectId} className={styles.label}>
        {label}
      </label>

      <select
        id={selectId}
        className={styles.input}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        {...props}
      >
        {children}
      </select>

      {error && (
        <p id={errorId} className={styles.error}>
          {error}
        </p>
      )}
    </div>
  );
}
