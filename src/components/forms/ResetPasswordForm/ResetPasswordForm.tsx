"use client";

import { useActionState } from "react";
import { resetPasswordAction } from "@/actions/auth";
import type { FormState } from "@/lib/form-state";
import Button from "@/components/ui/Button/Button";
import Field from "@/components/ui/Field/Field";
import styles from "../AuthForm.module.css";

type ResetPasswordFormProps = {
  token: string;
};

const initialState: FormState = {};

export default function ResetPasswordForm({ token }: ResetPasswordFormProps) {
  const [state, formAction, pending] = useActionState(
    resetPasswordAction,
    initialState,
  );

  const errors = state.fieldErrors ?? {};

  return (
    <form action={formAction} className={styles.form} noValidate>
      <input type="hidden" name="token" value={token} />

      <Field
        label="Новий пароль"
        name="password"
        type="password"
        autoComplete="new-password"
        error={errors.password?.[0]}
        required
      />

      <Field
        label="Повторіть пароль"
        name="confirmPassword"
        type="password"
        autoComplete="new-password"
        error={errors.confirmPassword?.[0]}
        required
      />

      {state.error && (
        <p role="alert" className={styles.error}>
          {state.error}
        </p>
      )}

      <Button type="submit" disabled={pending}>
        Зберегти пароль
      </Button>
    </form>
  );
}
