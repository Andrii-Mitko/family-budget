import type { ComponentPropsWithoutRef } from "react";
import styles from "./Field.module.css";

type FieldProps = ComponentPropsWithoutRef<"input"> & {
  label: string;
  error?: string;
};

export default function Field({ label, error, id, ...props }: FieldProps) {
  const inputId = id ?? props.name;
  const errorId = `${inputId}-error`;

  return (
    <div className={styles.field}>
      <label htmlFor={inputId} className={styles.label}>
        {label}
      </label>

      <input
        id={inputId}
        className={styles.input}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        {...props}
      />

      {error && (
        <p id={errorId} className={styles.error}>
          {error}
        </p>
      )}
    </div>
  );
}
