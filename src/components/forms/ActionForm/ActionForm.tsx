"use client";

import { useActionState, useId, type ComponentPropsWithoutRef } from "react";
import type { FormState } from "@/lib/form-state";
import Button from "@/components/ui/Button/Button";
import Field from "@/components/ui/Field/Field";
import styles from "./ActionForm.module.css";

export type ActionFormField = Pick<
  ComponentPropsWithoutRef<"input">,
  "type" | "inputMode" | "step" | "min" | "max" | "maxLength" | "autoComplete"
> & {
  name: string;
  label: string;
  defaultValue?: string | number;
  hideLabel?: boolean;
};

type ActionFormProps = {
  action: (prevState: FormState, formData: FormData) => Promise<FormState>;
  fields: ActionFormField[];
  submitLabel: string;
  hidden?: Record<string, string>;
  inline?: boolean;
  variant?: "primary" | "secondary";
};

const initialState: FormState = {};

export default function ActionForm({
  action,
  fields,
  submitLabel,
  hidden,
  inline = false,
  variant = "secondary",
}: ActionFormProps) {
  const uid = useId();
  const [state, formAction, pending] = useActionState(action, initialState);

  const errors = state.fieldErrors ?? {};
  const values = state.values ?? {};

  return (
    <form
      action={formAction}
      className={inline ? `${styles.form} ${styles.inline}` : styles.form}
      noValidate
    >
      {hidden &&
        Object.entries(hidden).map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}

      <div className={styles.fields}>
        {fields.map(({ name, defaultValue, ...field }) => (
          <Field
            key={name}
            name={name}
            id={`${uid}-${name}`}
            defaultValue={values[name] ?? defaultValue}
            error={errors[name]?.[0]}
            required
            {...field}
          />
        ))}

        {state.error && (
          <p role="alert" className={styles.error}>
            {state.error}
          </p>
        )}
      </div>

      <Button type="submit" variant={variant} disabled={pending}>
        {submitLabel}
      </Button>
    </form>
  );
}
