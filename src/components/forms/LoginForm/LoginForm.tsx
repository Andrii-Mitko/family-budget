"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { loginAction } from "@/actions/auth";
import type { FormState } from "@/lib/form-state";
import Button from "@/components/ui/Button/Button";
import Field from "@/components/ui/Field/Field";
import { useFormAction } from "@/hooks/useFormAction";
import styles from "../AuthForm.module.css";

const initialState: FormState = {};

// Вхід як у застосунку: пошта, пароль, кнопка, під нею "Забули пароль?"
export default function LoginForm() {
  const t = useTranslations("auth");
  const [state, formAction, pending] = useFormAction(
    loginAction,
    initialState,
    "unknown",
  );

  const errors = state.fieldErrors ?? {};
  const values = state.values ?? {};

  return (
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

      <Field
        label={t("password")}
        hideLabel
        placeholder={t("password")}
        name="password"
        type="password"
        autoComplete="current-password"
        error={errors.password?.[0]}
        required
      />

      {state.error && (
        <p role="alert" className={styles.error}>
          {state.error}
        </p>
      )}

      <Button type="submit" disabled={pending}>
        {t("submitLogin")}
      </Button>

      <Link href="/forgot-password" className={styles.link}>
        {t("forgot")}
      </Link>
    </form>
  );
}
