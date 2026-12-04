"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { deleteAccountAction } from "@/actions/account";
import Button from "@/components/ui/Button/Button";
import type { FormState } from "@/lib/form-state";
import styles from "./DeleteAccountForm.module.css";

type DeleteAccountFormProps = {
  isOwner: boolean;
};

const initialState: FormState = {};

export default function DeleteAccountForm({ isOwner }: DeleteAccountFormProps) {
  const t = useTranslations("profile");
  const tc = useTranslations("common");
  const [state, formAction, isPending] = useActionState(
    deleteAccountAction,
    initialState,
  );

  return (
    <details className={styles.details}>
      <summary className={styles.summary}>
        {isOwner ? t("deleteFamilySummary") : t("deleteAccountSummary")}
      </summary>

      <form action={formAction} className={styles.form}>
        <p className={styles.warning}>
          {isOwner ? t("deleteFamilyWarning") : t("deleteAccountWarning")}
        </p>

        <label className={styles.label} htmlFor="delete-password">
          {t("deletePassword")}
        </label>
        <input
          id="delete-password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className={styles.input}
        />

        {state.error && (
          <p className={styles.error} role="alert">
            {state.error}
          </p>
        )}

        <Button type="submit" variant="danger" disabled={isPending}>
          {isPending
            ? tc("loading")
            : isOwner
              ? t("deleteFamilyButton")
              : t("deleteAccountButton")}
        </Button>
      </form>
    </details>
  );
}
