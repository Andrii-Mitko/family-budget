"use client";

import { useActionState } from "react";
import Link from "next/link";
import { loginAction } from "@/actions/auth";
import type { FormState } from "@/lib/form-state";
import Button from "@/components/ui/Button/Button";
import Field from "@/components/ui/Field/Field";
import styles from "../AuthForm.module.css";

const initialState: FormState = {};

export default function LoginForm() {
  const [state, formAction, pending] = useActionState(
    loginAction,
    initialState,
  );

  const errors = state.fieldErrors ?? {};
  const values = state.values ?? {};

  return (
    <form action={formAction} className={styles.form} noValidate>
      <Field
        label="Електронна пошта"
        name="email"
        type="email"
        inputMode="email"
        autoComplete="email"
        defaultValue={values.email}
        error={errors.email?.[0]}
        required
      />

      <Field
        label="Пароль"
        name="password"
        type="password"
        autoComplete="current-password"
        error={errors.password?.[0]}
        required
      />

      <Link href="/forgot-password" className={styles.link}>
        Забули пароль?
      </Link>

      {state.error && (
        <p role="alert" className={styles.error}>
          {state.error}
        </p>
      )}

      <Button type="submit" disabled={pending}>
        Увійти
      </Button>
    </form>
  );
}
