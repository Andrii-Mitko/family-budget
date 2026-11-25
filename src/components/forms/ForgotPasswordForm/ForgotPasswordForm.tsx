"use client";

import { useActionState } from "react";
import Link from "next/link";
import { forgotPasswordAction } from "@/actions/auth";
import type { FormState } from "@/lib/form-state";
import Button from "@/components/ui/Button/Button";
import Field from "@/components/ui/Field/Field";
import styles from "../AuthForm.module.css";

const initialState: FormState = {};

export default function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(
    forgotPasswordAction,
    initialState,
  );

  const errors = state.fieldErrors ?? {};
  const values = state.values ?? {};

  return (
    <div className={styles.form}>
      {state.success ? (
        <p role="status" className={styles.success}>
          Якщо акаунт із такою поштою існує, ми надіслали лист із посиланням для
          відновлення. Перевірте також папку «Спам».
        </p>
      ) : (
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

          <Button type="submit" disabled={pending}>
            Надіслати посилання
          </Button>
        </form>
      )}

      <Link href="/login" className={styles.link}>
        ← Назад до входу
      </Link>
    </div>
  );
}
