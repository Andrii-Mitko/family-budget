"use client";

import { useState, type FormEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import { addExpenseAction } from "@/actions/expenses";
import AmountField from "@/components/forms/AmountField/AmountField";
import CategoryPicker from "@/components/forms/CategoryPicker/CategoryPicker";
import DateField from "@/components/forms/DateField/DateField";
import Button from "@/components/ui/Button/Button";
import { intlLocales, isLocale, defaultLocale } from "@/i18n/config";
import { COMMENT_MAX_LENGTH } from "@/lib/comment";
import type { PickerGroup } from "@/lib/data/expenses";
import { formatDayLabel } from "@/lib/format";
import type { FormState } from "@/lib/form-state";
import { useFormAction } from "@/hooks/useFormAction";
import styles from "./ExpenseForm.module.css";

type ExpenseFormProps = {
  groups: PickerGroup[];
  // YYYY-MM-DD: дата за замовчуванням і верхня межа
  today: string;
  // YYYY-MM-DD: найраніша дата, яку ще можна записати
  minDate: string;
};

const initialState: FormState = {};

// Форма як у застосунку: сума, коментар, дата, категорія сіткою, кнопка внизу
export default function ExpenseForm({
  groups,
  today,
  minDate,
}: ExpenseFormProps) {
  const t = useTranslations("expenses");
  const locale = useLocale();
  const [state, formAction, isPending] = useFormAction(
    addExpenseAction,
    initialState,
  );
  // Дата останньої відправки: витрата не за сьогодні не з'явиться в "Сьогодні"
  const [submittedDate, setSubmittedDate] = useState(today);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    const date = new FormData(event.currentTarget).get("date");
    setSubmittedDate(typeof date === "string" ? date : today);
  };

  const errors = state.fieldErrors ?? {};
  const values = state.values ?? {};
  const intlLocale = intlLocales[isLocale(locale) ? locale : defaultLocale];

  return (
    <form action={formAction} onSubmit={handleSubmit} className={styles.form}>
      <div className={styles.card}>
        <AmountField
          label={t("amountLabel")}
          defaultValue={values.amount}
          error={errors.amount?.[0]}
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

      <CategoryPicker groups={groups} defaultValue={values.categoryId} />

      {errors.categoryId?.[0] && (
        <p className={styles.error} role="alert">
          {t("categoryRequired")}
        </p>
      )}

      {state.error && (
        <p className={styles.error} role="alert">
          {state.error}
        </p>
      )}

      {state.success && submittedDate !== today && (
        <p className={styles.notice} role="status">
          {t("addedFor", { day: formatDayLabel(submittedDate, intlLocale) })}
        </p>
      )}

      <Button type="submit" disabled={isPending}>
        {t("submit")}
      </Button>
    </form>
  );
}
