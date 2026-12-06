"use client";

import { useActionState, useEffect, useId, useRef } from "react";
import { Pencil } from "lucide-react";
import { updateExpenseAction } from "@/actions/expenses";
import type {
  ExpenseListItem,
  PickerCategory,
  PickerGroup,
} from "@/lib/data/expenses";
import type { FormState } from "@/lib/form-state";
import Button from "@/components/ui/Button/Button";
import Field from "@/components/ui/Field/Field";
import IconButton from "@/components/ui/IconButton/IconButton";

import styles from "../CategoryPicker/CategoryPicker.module.css";
import formStyles from "./ExpenseEditForm.module.css";

type ExpenseEditFormProps = {
  expense: ExpenseListItem;
  groups: PickerGroup[];
  today: string;
  labels: {
    edit: string;
    amount: string;
    date: string;
    category: string;
    cancel: string;
    save: string;
  };
};

type OptionGroup = {
  key: string;
  label: string;
  categories: PickerCategory[];
};

const initialState: FormState = {};

// <optgroup> не вкладаються, тому підрозділ стає окремою групою «Розділ · Підрозділ»
function toOptionGroups(groups: PickerGroup[]): OptionGroup[] {
  return groups
    .flatMap((group) => [
      {
        key: group.id,
        label: group.name,
        categories: group.categories.filter(
          (category) => category.subgroupId === null,
        ),
      },
      ...group.subgroups.map((subgroup) => ({
        key: `${group.id}-${subgroup.id}`,
        label: `${group.name} · ${subgroup.name}`,
        categories: group.categories.filter(
          (category) => category.subgroupId === subgroup.id,
        ),
      })),
    ])
    .filter((option) => option.categories.length > 0);
}

export default function ExpenseEditForm({
  expense,
  groups,
  today,
  labels,
}: ExpenseEditFormProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  const [state, formAction, pending] = useActionState(
    updateExpenseAction,
    initialState,
  );

  useEffect(() => {
    if (state.success) {
      dialogRef.current?.close();
    }
  }, [state]);

  const open = () => dialogRef.current?.showModal();

  const close = () => dialogRef.current?.close();

  const errors = state.fieldErrors ?? {};
  const values = state.values ?? {};

  const optionGroups = toOptionGroups(groups);

  // Прихована або видалена категорія: показуємо її окремо, щоб не загубити поточне значення
  const isCurrentListed = groups.some((group) =>
    group.categories.some((category) => category.id === expense.categoryId),
  );

  return (
    <>
      <IconButton
        type="button"
        label={labels.edit}
        size="sm"
        variant="ghost"
        onClick={open}
      >
        <Pencil size={18} aria-hidden="true" />
      </IconButton>

      <dialog
        ref={dialogRef}
        className={styles.dialog}
        aria-labelledby={titleId}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            close();
          }
        }}
      >
        <form action={formAction} className={styles.form} noValidate>
          <h2 id={titleId} className={styles.dialogTitle}>
            {labels.edit}
          </h2>

          <input type="hidden" name="id" value={expense.id} />

          <div className={formStyles.categoryField}>
            <label htmlFor={`${titleId}-category`}>{labels.category}</label>

            <select
              id={`${titleId}-category`}
              className={formStyles.select}
              name="categoryId"
              defaultValue={String(values.categoryId ?? expense.categoryId)}
              required
            >
              {!isCurrentListed && (
                <option value={expense.categoryId}>
                  {expense.categoryName}
                </option>
              )}

              {optionGroups.map((option) => (
                <optgroup key={option.key} label={option.label}>
                  {option.categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>

            {errors.categoryId?.[0] && (
              <p role="alert" className={styles.error}>
                {errors.categoryId[0]}
              </p>
            )}
          </div>

          <Field
            label={labels.amount}
            name="amount"
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0.01"
            defaultValue={values.amount ?? expense.amount}
            error={errors.amount?.[0]}
            required
          />

          <Field
            label={labels.date}
            name="date"
            type="date"
            max={today}
            defaultValue={values.date ?? expense.date}
            error={errors.date?.[0]}
            required
          />

          {state.error && (
            <p role="alert" className={styles.error}>
              {state.error}
            </p>
          )}

          <div className={styles.actions}>
            <Button type="button" variant="secondary" onClick={close}>
              {labels.cancel}
            </Button>

            <Button type="submit" disabled={pending}>
              {pending ? "..." : labels.save}
            </Button>
          </div>
        </form>
      </dialog>
    </>
  );
}
