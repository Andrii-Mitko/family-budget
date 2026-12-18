"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { registerAction } from "@/actions/auth";
import type { FormState } from "@/lib/form-state";
import Button from "@/components/ui/Button/Button";
import Field from "@/components/ui/Field/Field";
import { useFormAction } from "@/hooks/useFormAction";
import styles from "../AuthForm.module.css";

type Mode = "create" | "join";

const initialState: FormState = {};

// Реєстрація як у застосунку: перемикач "Створити сім'ю / Приєднатися",
// підказка й поля з підписами всередині
export default function RegisterForm() {
  const t = useTranslations("auth");
  const [state, formAction, pending] = useFormAction(
    registerAction,
    initialState,
    "unknown",
  );
  const [mode, setMode] = useState<Mode>(
    state.values?.mode === "join" ? "join" : "create",
  );

  const errors = state.fieldErrors ?? {};
  const values = state.values ?? {};

  return (
    <form action={formAction} className={styles.form} noValidate>
      <fieldset className={styles.segment}>
        <legend className="visually-hidden">{t("modeLegend")}</legend>

        {(["create", "join"] as const).map((value) => (
          <label key={value} className={styles.segmentItem}>
            <input
              type="radio"
              name="mode"
              value={value}
              className="visually-hidden"
              checked={mode === value}
              onChange={() => setMode(value)}
            />
            {value === "create" ? t("create") : t("join")}
          </label>
        ))}
      </fieldset>

      <p className={styles.hint}>
        {mode === "create" ? t("createHint") : t("joinHint")}
      </p>

      {mode === "create" ? (
        <Field
          key="familyName"
          label={t("familyName")}
          hideLabel
          placeholder={t("familyName")}
          name="familyName"
          maxLength={50}
          defaultValue={values.familyName}
          error={errors.familyName?.[0]}
          required
        />
      ) : (
        <Field
          key="inviteCode"
          label={t("inviteCode")}
          hideLabel
          placeholder={t("inviteCode")}
          name="inviteCode"
          autoComplete="off"
          autoCapitalize="characters"
          maxLength={9}
          defaultValue={values.inviteCode}
          error={errors.inviteCode?.[0]}
          required
        />
      )}

      <Field
        label={t("displayName")}
        hideLabel
        placeholder={t("displayName")}
        name="displayName"
        autoComplete="name"
        maxLength={50}
        defaultValue={values.displayName}
        error={errors.displayName?.[0]}
        required
      />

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
        label={t("newPassword")}
        hideLabel
        placeholder={t("newPassword")}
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
        {t("submitRegister")}
      </Button>
    </form>
  );
}
