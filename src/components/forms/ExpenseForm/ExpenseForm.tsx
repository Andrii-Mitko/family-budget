"use client";

import { useActionState } from "react";
import { addExpenseAction } from "@/actions/expenses";
import type { FormState } from "@/lib/form-state";
import Button from "@/components/ui/Button/Button";
import Field from "@/components/ui/Field/Field";
import Select from "@/components/ui/Select/Select";
import styles from "../SettingsForm.module.css";

type ExpenseFormProps = {
  categories: { id: string; name: string }[];
  defaultDate: string;
  minDate: string;
  maxDate: string;
};

const initialState: FormState = {};

export default function ExpenseForm({
  categories,
  defaultDate,
  minDate,
  maxDate,
}: ExpenseFormProps) {
  const [state, formAction, pending] = useActionState(
    addExpenseAction,
    initialState,
  );

  const errors = state.fieldErrors ?? {};
  const values = state.values ?? {};

  return (
    <form action={formAction} className={styles.form} noValidate>
      <Select
        label="Категорія"
        name="categoryId"
        defaultValue={values.categoryId ?? ""}
        error={errors.categoryId?.[0]}
        required
      >
        <option value="" disabled>
          Оберіть категорію
        </option>

        {categories.map((category) => (
          <option key={category.id} value={category.id}>
            {category.name}
          </option>
        ))}
      </Select>

      <div className={styles.rowWide}>
        <Field
          label="Сума, ₴"
          name="amount"
          type="number"
          inputMode="decimal"
          step="0.01"
          min="0.01"
          defaultValue={values.amount}
          error={errors.amount?.[0]}
          required
        />

        <Field
          label="Дата"
          name="date"
          type="date"
          min={minDate}
          max={maxDate}
          defaultValue={values.date ?? defaultDate}
          error={errors.date?.[0]}
          required
        />
      </div>

      {state.error && (
        <p role="alert" className={styles.error}>
          {state.error}
        </p>
      )}

      <Button type="submit" disabled={pending}>
        Додати витрату
      </Button>
    </form>
  );
}
