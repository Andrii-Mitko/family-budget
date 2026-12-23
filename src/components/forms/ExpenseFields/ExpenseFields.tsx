import { useTranslations } from "next-intl";
import AmountField from "@/components/forms/AmountField/AmountField";
import DateField from "@/components/forms/DateField/DateField";
import { COMMENT_MAX_LENGTH } from "@/lib/comment";
import styles from "./ExpenseFields.module.css";

type ExpenseFieldsProps = {
  // Початкові значення полів
  amount?: string;
  comment?: string;
  // YYYY-MM-DD
  date: string;
  min?: string;
  max: string;
  errors: { amount?: string; comment?: string; date?: string };
  autoFocus?: boolean;
};

// Сума, коментар і дата в одній картці, як у застосунку: однаково
// в додаванні й редагуванні витрати. Поля з name — для form action
export default function ExpenseFields({
  amount,
  comment,
  date,
  min,
  max,
  errors,
  autoFocus = false,
}: ExpenseFieldsProps) {
  const t = useTranslations("expenses");

  return (
    <div className={styles.card}>
      <AmountField
        label={t("amountLabel")}
        defaultValue={amount}
        error={errors.amount}
        autoFocus={autoFocus}
      />

      <input
        className={styles.comment}
        name="comment"
        type="text"
        maxLength={COMMENT_MAX_LENGTH}
        placeholder={t("commentPlaceholder")}
        aria-label={t("commentPlaceholder")}
        aria-invalid={errors.comment ? true : undefined}
        defaultValue={comment}
      />
      {errors.comment && (
        <p className={styles.error} role="alert">
          {errors.comment}
        </p>
      )}

      <DateField
        label={t("date")}
        defaultValue={date}
        min={min}
        max={max}
        error={errors.date}
      />
    </div>
  );
}
