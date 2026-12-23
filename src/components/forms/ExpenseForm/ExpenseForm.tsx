"use client";

import { useTranslations } from "next-intl";
import { addExpenseAction } from "@/actions/expenses";
import AmountField from "@/components/forms/AmountField/AmountField";
import DateField from "@/components/forms/DateField/DateField";
import Button from "@/components/ui/Button/Button";
import { useFormAction } from "@/hooks/useFormAction";
import { COMMENT_MAX_LENGTH } from "@/lib/comment";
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
  const [state, formAction, isPending] = useFormAction(
    async (prevState: FormState, formData: FormData): Promise<FormState> => {
      const result = await addExpenseAction(prevState, formData);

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

      <div className={styles.card}>
        <AmountField
          label={t("amountLabel")}
          defaultValue={values.amount}
          error={errors.amount?.[0]}
          autoFocus
        />

        <input
          className={styles.comment}
          name="comment"
          type="text"
          maxLength={COMMENT_MAX_LENGTH}
          placeholder={t("commentPlaceholder")}
          aria-label={t("commentPlaceholder")}
          defaultValue={values.comment}
        />

        <DateField
          label={t("date")}
          defaultValue={values.date ?? today}
          min={minDate}
          max={today}
          error={errors.date?.[0]}
        />
      </div>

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
