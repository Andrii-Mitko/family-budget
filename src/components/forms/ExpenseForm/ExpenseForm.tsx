"use client";

import { useTranslations } from "next-intl";
import { addExpenseAction } from "@/actions/expenses";
import ExpenseFields from "@/components/forms/ExpenseFields/ExpenseFields";
import Button from "@/components/ui/Button/Button";
import { useFormAction } from "@/hooks/useFormAction";
import { useSafeRetry } from "@/hooks/useSafeRetry";
import type { FormState } from "@/lib/form-state";
import styles from "./ExpenseForm.module.css";

type ExpenseFormProps = {
  categoryId: string;
  // YYYY-MM-DD: дата за замовчуванням і верхня межа
  today: string;
  // YYYY-MM-DD: найраніша дата, яку ще можна записати
  minDate: string;
  // Сервер зберіг витрату; date — на який день її записано
  onAdded: (date: string) => void;
};

const initialState: FormState = {};

// Останній крок додавання: сума, коментар і дата для вже вибраної категорії
export default function ExpenseForm({
  categoryId,
  today,
  minDate,
  onAdded,
}: ExpenseFormProps) {
  const t = useTranslations("expenses");
  const addExpense = useSafeRetry(addExpenseAction);
  const [state, formAction, isPending] = useFormAction(
    async (prevState: FormState, formData: FormData): Promise<FormState> => {
      const result = await addExpense(prevState, formData);

      if (result.success) {
        const date = formData.get("date");
        onAdded(typeof date === "string" ? date : today);
      }

      return result;
    },
    initialState,
  );

  const errors = state.fieldErrors ?? {};
  const values = state.values ?? {};

  return (
    <form action={formAction} className={styles.form}>
      <input type="hidden" name="categoryId" value={categoryId} />

      <ExpenseFields
        amount={values.amount}
        comment={values.comment}
        date={values.date ?? today}
        min={minDate}
        max={today}
        errors={{
          amount: errors.amount?.[0],
          comment: errors.comment?.[0],
          date: errors.date?.[0],
        }}
        autoFocus
      />

      {errors.categoryId?.[0] && (
        <p className={styles.error} role="alert">
          {errors.categoryId[0]}
        </p>
      )}

      {state.error && (
        <p className={styles.error} role="alert">
          {state.error}
        </p>
      )}

      <Button type="submit" disabled={isPending}>
        {t("submit")}
      </Button>
    </form>
  );
}
