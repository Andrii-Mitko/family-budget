"use client";

import { useActionState } from "react";
import { addBudgetItemAction } from "@/actions/settings";
import type { FormState } from "@/lib/form-state";
import Button from "@/components/ui/Button/Button";
import Field from "@/components/ui/Field/Field";
import styles from "../SettingsForm.module.css";

type BudgetItemFormProps = {
  type: "income" | "fixed";
};

const initialState: FormState = {};

export default function BudgetItemForm({ type }: BudgetItemFormProps) {
  const [state, formAction, pending] = useActionState(
    addBudgetItemAction,
    initialState,
  );

  const errors = state.fieldErrors ?? {};
  const values = state.values ?? {};

  return (
    <form action={formAction} className={styles.form} noValidate>
      <input type="hidden" name="type" value={type} />

      <Field
        label="Назва"
        name="title"
        id={`${type}-title`}
        defaultValue={values.title}
        error={errors.title?.[0]}
        required
      />

      <Field
        label="Сума, ₴"
        name="amount"
        id={`${type}-amount`}
        type="number"
        inputMode="decimal"
        step="0.01"
        min="0.01"
        defaultValue={values.amount}
        error={errors.amount?.[0]}
        required
      />

      {state.error && (
        <p role="alert" className={styles.error}>
          {state.error}
        </p>
      )}

      <Button type="submit" variant="secondary" disabled={pending}>
        Додати
      </Button>
    </form>
  );
}
