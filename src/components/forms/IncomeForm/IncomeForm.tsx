"use client";

import { useRef, useState, type FormEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import { addIncomeEntryAction } from "@/actions/income";
import AmountField from "@/components/forms/AmountField/AmountField";
import DateField from "@/components/forms/DateField/DateField";
import Button from "@/components/ui/Button/Button";
import { defaultLocale, intlLocales, isLocale } from "@/i18n/config";
import { COMMENT_MAX_LENGTH } from "@/lib/comment";
import { formatDayLabel } from "@/lib/format";
import type { FormState } from "@/lib/form-state";
import { useFormAction } from "@/hooks/useFormAction";
import { useSafeRetry } from "@/hooks/useSafeRetry";
import styles from "./IncomeForm.module.css";

type IncomeFormProps = {
  suggestions: string[];
  // YYYY-MM-DD: значення за замовчуванням і верхня межа дати
  today: string;
  // YYYY-MM-DD: найраніша дата, яку ще можна записати
  minDate: string;
};

const initialState: FormState = {};

const MAX_SUGGESTIONS = 6;

// Форма як у застосунку: сума, назва з підказками, коментар, дата
export default function IncomeForm({
  suggestions,
  today,
  minDate,
}: IncomeFormProps) {
  const t = useTranslations("income");
  const locale = useLocale();
  const [state, formAction, isPending] = useFormAction(
    useSafeRetry(addIncomeEntryAction),
    initialState,
  );
  const titleRef = useRef<HTMLInputElement>(null);
  // Що вже введено в назву: від цього залежать підказки
  const [query, setQuery] = useState("");
  const [submittedDate, setSubmittedDate] = useState(today);

  const normalized = query.trim().toLowerCase();
  const visibleSuggestions = suggestions
    .filter(
      (title) =>
        title.toLowerCase().includes(normalized) &&
        title.toLowerCase() !== normalized,
    )
    .slice(0, MAX_SUGGESTIONS);

  const pickSuggestion = (title: string) => {
    if (titleRef.current) {
      titleRef.current.value = title;
    }

    setQuery(title);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    const date = new FormData(event.currentTarget).get("date");
    setSubmittedDate(typeof date === "string" ? date : today);
  };

  const errors = state.fieldErrors ?? {};
  const values = state.values ?? {};
  const intlLocale = intlLocales[isLocale(locale) ? locale : defaultLocale];
  const isPreviousMonth = submittedDate.slice(0, 7) !== today.slice(0, 7);

  return (
    <form
      action={formAction}
      onSubmit={handleSubmit}
      // Після збереження форма очищується: підказки теж повертаються
      onReset={() => setQuery("")}
      className={styles.form}
    >
      <div className={styles.card}>
        <AmountField
          label={t("amountLabel")}
          defaultValue={values.amount}
          error={errors.amount?.[0]}
        />

        <div className={styles.field}>
          <input
            ref={titleRef}
            className={styles.input}
            name="title"
            type="text"
            maxLength={100}
            autoComplete="off"
            placeholder={t("titlePlaceholder")}
            aria-label={t("entryTitle")}
            defaultValue={values.title}
            onChange={(event) => setQuery(event.target.value)}
            aria-invalid={errors.title ? true : undefined}
            required
          />

          {errors.title?.[0] && (
            <p className={styles.error} role="alert">
              {errors.title[0]}
            </p>
          )}
        </div>

        {visibleSuggestions.length > 0 && (
          <div className={styles.suggestions}>
            {visibleSuggestions.map((title) => (
              <button
                key={title}
                type="button"
                className={styles.chip}
                onClick={() => pickSuggestion(title)}
              >
                {title}
              </button>
            ))}
          </div>
        )}

        <input
          className={styles.input}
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

      {state.error && (
        <p className={styles.error} role="alert">
          {state.error}
        </p>
      )}

      {state.success && isPreviousMonth && (
        <p className={styles.notice} role="status">
          {t("addedForPrevious", {
            day: formatDayLabel(submittedDate, intlLocale),
          })}
        </p>
      )}

      <Button type="submit" disabled={isPending}>
        {t("submitIncome")}
      </Button>
    </form>
  );
}
