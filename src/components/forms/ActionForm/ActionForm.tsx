"use client";

import { useId, type ComponentPropsWithoutRef } from "react";
import { Check, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import type { FormState } from "@/lib/form-state";
import Button from "@/components/ui/Button/Button";
import Field from "@/components/ui/Field/Field";
import IconButton from "@/components/ui/IconButton/IconButton";
import { useFormAction } from "@/hooks/useFormAction";
import styles from "./ActionForm.module.css";

const icons = { save: Check, add: Plus };

export type ActionFormField = Pick<
  ComponentPropsWithoutRef<"input">,
  | "type"
  | "inputMode"
  | "step"
  | "min"
  | "max"
  | "maxLength"
  | "autoComplete"
  | "placeholder"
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
  // Якщо задано, замість тексту показується іконка
  submitIcon?: keyof typeof icons;
};

const initialState: FormState = {};

export default function ActionForm({
  action,
  fields,
  submitLabel,
  hidden,
  inline = false,
  variant = "secondary",
  submitIcon,
}: ActionFormProps) {
  const uid = useId();
  const t = useTranslations("errors");
  const [state, formAction, pending] = useFormAction(action, initialState);

  const errors = state.fieldErrors ?? {};
  const values = state.values ?? {};
  const Icon = submitIcon ? icons[submitIcon] : null;

  // Код помилки → переклад; невідомий код показуємо як є
  const translateError = (code: string | undefined): string | undefined => {
    if (!code) {
      return undefined;
    }

    return t.has(code) ? t(code) : code;
  };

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
            error={translateError(errors[name]?.[0])}
            required
            {...field}
          />
        ))}

        {state.error && (
          <p role="alert" className={styles.error}>
            {translateError(state.error)}
          </p>
        )}
      </div>

      {Icon ? (
        <IconButton
          type="submit"
          label={submitLabel}
          variant={variant === "primary" ? "primary" : "default"}
          disabled={pending}
        >
          <Icon size={18} aria-hidden="true" />
        </IconButton>
      ) : (
        <Button type="submit" variant={variant} disabled={pending}>
          {submitLabel}
        </Button>
      )}
    </form>
  );
}
