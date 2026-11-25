"use client";

import { useActionState, useState } from "react";
import { registerAction } from "@/actions/auth";
import type { FormState } from "@/lib/form-state";
import Button from "@/components/ui/Button/Button";
import Field from "@/components/ui/Field/Field";
import styles from "../AuthForm.module.css";

type Mode = "create" | "join";

const initialState: FormState = {};

export default function RegisterForm() {
  const [state, formAction, pending] = useActionState(
    registerAction,
    initialState,
  );
  const [mode, setMode] = useState<Mode>("create");

  const errors = state.fieldErrors ?? {};
  const values = state.values ?? {};

  return (
    <form action={formAction} className={styles.form} noValidate>
      <fieldset className={styles.fieldset}>
        <legend className={styles.legend}>Що ви хочете зробити?</legend>

        <label className={styles.choice}>
          <input
            type="radio"
            name="mode"
            value="create"
            checked={mode === "create"}
            onChange={() => setMode("create")}
          />
          Створити нову сім’ю
        </label>

        <label className={styles.choice}>
          <input
            type="radio"
            name="mode"
            value="join"
            checked={mode === "join"}
            onChange={() => setMode("join")}
          />
          Приєднатись до існуючої
        </label>
      </fieldset>

      {mode === "create" ? (
        <Field
          key="familyName"
          label="Прізвище сім’ї"
          name="familyName"
          defaultValue={values.familyName}
          error={errors.familyName?.[0]}
          required
        />
      ) : (
        <Field
          key="inviteCode"
          label="Код сім’ї (його дає керуючий або глава сім’ї)"
          name="inviteCode"
          autoComplete="off"
          maxLength={9}
          defaultValue={values.inviteCode}
          error={errors.inviteCode?.[0]}
          required
        />
      )}

      <Field
        label="Ваше ім’я"
        name="displayName"
        autoComplete="name"
        defaultValue={values.displayName}
        error={errors.displayName?.[0]}
        required
      />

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
        autoComplete="new-password"
        error={errors.password?.[0]}
        required
      />

      {state.error && (
        <p role="alert" className={styles.error}>
          {state.error}
        </p>
      )}

      <Button type="submit" disabled={pending}>
        {mode === "create" ? "Створити сім’ю" : "Надіслати заявку"}
      </Button>
    </form>
  );
}
