"use client";

import { useActionState, useId } from "react";
import { useTranslations } from "next-intl";
import { addIncomeEntryAction } from "@/actions/income";
import Button from "@/components/ui/Button/Button";
import type { FormState } from "@/lib/form-state";
import CommentField from "@/components/forms/CommentField/CommentField";
import styles from "./IncomeForm.module.css";

type IncomeFormProps = {
  suggestions: string[];
  // YYYY-MM-DD: значення за замовчуванням і верхня межа дати
  today: string;
};

const initialState: FormState = {};

export default function IncomeForm({ suggestions, today }: IncomeFormProps) {
  const t = useTranslations("income");
  const [state, formAction, isPending] = useActionState(
    addIncomeEntryAction,
    initialState,
  );
  const listId = useId();

  return (
    <form action={formAction} className={styles.form}>
      <div className={styles.field}>
        <label htmlFor="income-title" className={styles.label}>
          {t("entryTitle")}
        </label>
        <input
          id="income-title"
          name="title"
          type="text"
          list={listId}
          maxLength={100}
          autoComplete="off"
          required
          placeholder={t("entryTitlePlaceholder")}
          defaultValue={state.values?.title}
          className={styles.input}
        />
        <datalist id={listId}>
          {suggestions.map((title) => (
            <option key={title} value={title} />
          ))}
        </datalist>
        {state.fieldErrors?.title?.[0] && (
          <p className={styles.error} role="alert">
            {state.fieldErrors.title[0]}
          </p>
        )}
      </div>

      <div className={styles.field}>
        <label htmlFor="income-amount" className={styles.label}>
          {t("amount")}
        </label>
        <input
          id="income-amount"
          name="amount"
          type="number"
          inputMode="decimal"
          step="0.01"
          min="0.01"
          required
          defaultValue={state.values?.amount}
          className={styles.input}
        />
        {state.fieldErrors?.amount?.[0] && (
          <p className={styles.error} role="alert">
            {state.fieldErrors.amount[0]}
          </p>
        )}
      </div>

      <div className={styles.field}>
        <label htmlFor="income-date" className={styles.label}>
          {t("date")}
        </label>
        <input
          id="income-date"
          name="date"
          type="date"
          max={today}
          required
          defaultValue={state.values?.date ?? today}
          className={styles.input}
        />
        {state.fieldErrors?.date?.[0] && (
          <p className={styles.error} role="alert">
            {state.fieldErrors.date[0]}
          </p>
        )}
      </div>

      <CommentField
        defaultValue={state.values?.comment}
        error={state.fieldErrors?.comment?.[0]}
      />

      {state.error && (
        <p className={styles.error} role="alert">
          {state.error}
        </p>
      )}

      <Button type="submit" variant="primary" disabled={isPending}>
        {t("submit")}
      </Button>
    </form>
  );
}
