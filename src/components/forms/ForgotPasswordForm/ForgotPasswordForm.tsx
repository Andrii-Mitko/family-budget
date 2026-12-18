"use client";

import { useTranslations } from "next-intl";
import { forgotPasswordAction } from "@/actions/auth";
import type { FormState } from "@/lib/form-state";
import Button from "@/components/ui/Button/Button";
import Field from "@/components/ui/Field/Field";
import { useFormAction } from "@/hooks/useFormAction";
import styles from "../AuthForm.module.css";

const initialState: FormState = {};

export default function ForgotPasswordForm() {
  const t = useTranslations("auth");
  const [state, formAction, pending] = useFormAction(
    forgotPasswordAction,
    initialState,
    "unknown",
  );

  const errors = state.fieldErrors ?? {};
  const values = state.values ?? {};

  return (
    <div className={styles.form}>
      {state.success ? (
        <p role="status" className={styles.success}>
          {t("forgotSent")}
        </p>
      ) : (
        <form action={formAction} className={styles.form} noValidate>
          <Field
            label={t("email")}
            hideLabel
            placeholder={t("email")}
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            defaultValue={values.email}
            error={errors.email?.[0]}
            required
          />

          {state.error && (
            <p role="alert" className={styles.error}>
              {state.error}
            </p>
          )}

          <Button type="submit" disabled={pending}>
            {t("sendLink")}
          </Button>
        </form>
      )}
    </div>
  );
}
