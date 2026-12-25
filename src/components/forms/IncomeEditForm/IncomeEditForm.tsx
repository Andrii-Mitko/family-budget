"use client";

import { useEffect, useId, useRef, type CSSProperties } from "react";
import { Pencil } from "lucide-react";
import { useTranslations } from "next-intl";
import { updateIncomeEntryAction } from "@/actions/income";
import CommentField from "@/components/forms/CommentField/CommentField";
import Button from "@/components/ui/Button/Button";
import Field from "@/components/ui/Field/Field";
import IconButton from "@/components/ui/IconButton/IconButton";
import type { IncomeEntryRow } from "@/lib/data/income";
import type { FormState } from "@/lib/form-state";
import { INCOME_COLOR } from "@/lib/group-colors";
import { useFormAction } from "@/hooks/useFormAction";

// Те саме вікно, що й у редагуванні витрати
import styles from "../CategoryPicker/CategoryPicker.module.css";

type IncomeEditFormProps = {
  entry: IncomeEntryRow;
  // YYYY-MM-DD: верхня межа дати
  today: string;
};

const initialState: FormState = {};

export default function IncomeEditForm({ entry, today }: IncomeEditFormProps) {
  const t = useTranslations("income");
  const tc = useTranslations("common");
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  const [state, formAction, pending] = useFormAction(
    updateIncomeEntryAction,
    initialState,
  );

  useEffect(() => {
    if (state.success) {
      dialogRef.current?.close();
    }
  }, [state]);

  const close = (): void => dialogRef.current?.close();

  const errors = state.fieldErrors ?? {};
  const values = state.values ?? {};

  return (
    <>
      <IconButton
        type="button"
        label={t("edit")}
        size="sm"
        variant="ghost"
        onClick={() => dialogRef.current?.showModal()}
      >
        <Pencil size={18} aria-hidden="true" />
      </IconButton>

      <dialog
        ref={dialogRef}
        className={styles.dialog}
        aria-labelledby={titleId}
        onClick={(event) => {
          // Клік по підложці закриває вікно
          if (event.target === event.currentTarget) {
            close();
          }
        }}
      >
        <form
          action={formAction}
          className={styles.form}
          style={{ "--field-tone": INCOME_COLOR } as CSSProperties}
          noValidate
        >
          <h2 id={titleId} className={styles.dialogTitle}>
            {t("edit")}
          </h2>

          <input type="hidden" name="id" value={entry.id} />

          <Field
            label={t("entryTitle")}
            name="title"
            maxLength={100}
            autoComplete="off"
            defaultValue={values.title ?? entry.title}
            error={errors.title?.[0]}
            required
          />

          <Field
            label={t("amount")}
            name="amount"
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0.01"
            defaultValue={values.amount ?? entry.amount}
            error={errors.amount?.[0]}
            required
          />

          <Field
            label={t("date")}
            name="date"
            type="date"
            max={today}
            defaultValue={values.date ?? entry.date}
            error={errors.date?.[0]}
            required
          />

          <CommentField
            defaultValue={values.comment ?? entry.comment}
            error={errors.comment?.[0]}
          />

          {state.error && (
            <p role="alert" className={styles.error}>
              {state.error}
            </p>
          )}

          <div className={styles.actions}>
            <Button type="button" variant="secondary" onClick={close}>
              {tc("cancel")}
            </Button>

            <Button type="submit" disabled={pending}>
              {pending ? "..." : t("save")}
            </Button>
          </div>
        </form>
      </dialog>
    </>
  );
}
