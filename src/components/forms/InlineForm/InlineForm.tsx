"use client";

import { useActionState, useId, type ReactNode } from "react";
import { Check, X } from "lucide-react";
import type { FormState } from "@/lib/form-state";
import Field from "@/components/ui/Field/Field";
import IconButton from "@/components/ui/IconButton/IconButton";
import styles from "./InlineForm.module.css";

type InlineFormProps = {
  action: (prevState: FormState, formData: FormData) => Promise<FormState>;
  hidden?: Record<string, string>;
  defaultValue?: string;
  label: string;
  placeholder?: string;
  submitLabel: string;
  maxLength?: number;
  onClose: () => void;
  // Додаткові поля, наприклад вибір іконки
  children?: ReactNode;
};

const initialState: FormState = {};

export default function InlineForm({
  action,
  hidden,
  defaultValue,
  label,
  placeholder,
  submitLabel,
  maxLength = 50,
  onClose,
  children,
}: InlineFormProps) {
  const uid = useId();

  // Форма закривається сама після успішного збереження
  const [state, formAction, pending] = useActionState(
    async (prevState: FormState, formData: FormData): Promise<FormState> => {
      const result = await action(prevState, formData);

      if (result.success) {
        onClose();
      }

      return result;
    },
    initialState,
  );

  return (
    <form
      action={formAction}
      className={styles.form}
      noValidate
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          onClose();
        }
      }}
    >
      {hidden &&
        Object.entries(hidden).map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}

      <div className={styles.row}>
        <div className={styles.input}>
          <Field
            label={label}
            hideLabel
            name="name"
            id={`${uid}-name`}
            placeholder={placeholder}
            maxLength={maxLength}
            autoComplete="off"
            defaultValue={state.values?.name ?? defaultValue}
            error={state.fieldErrors?.name?.[0]}
            autoFocus
            required
          />
        </div>

        <IconButton
          type="submit"
          label={submitLabel}
          variant="primary"
          disabled={pending}
        >
          <Check size={18} aria-hidden="true" />
        </IconButton>

        <IconButton label="Скасувати" onClick={onClose}>
          <X size={18} aria-hidden="true" />
        </IconButton>
      </div>

      {children}

      {state.error && (
        <p role="alert" className={styles.error}>
          {state.error}
        </p>
      )}
    </form>
  );
}
