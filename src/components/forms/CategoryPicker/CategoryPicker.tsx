"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { addExpenseAction } from "@/actions/expenses";
import type { PickerGroup } from "@/lib/data/expenses";
import type { FormState } from "@/lib/form-state";
import Button from "@/components/ui/Button/Button";
import Field from "@/components/ui/Field/Field";
import CommentField from "@/components/forms/CommentField/CommentField";
import styles from "./CategoryPicker.module.css";

type CategoryPickerProps = {
  groups: PickerGroup[];
  today: string;
};

type SelectedCategory = { id: string; name: string };

const initialState: FormState = {};

export default function CategoryPicker({ groups, today }: CategoryPickerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [selected, setSelected] = useState<SelectedCategory | null>(null);
  const [state, formAction, pending] = useActionState(
    addExpenseAction,
    initialState,
  );

  // Після успішного збереження закриваємо вікно й очищуємо форму
  useEffect(() => {
    if (state.success) {
      dialogRef.current?.close();
      formRef.current?.reset();
    }
  }, [state]);

  const open = (category: SelectedCategory): void => {
    setSelected(category);
    dialogRef.current?.showModal();
  };

  const close = (): void => dialogRef.current?.close();

  const errors = state.fieldErrors ?? {};
  const values = state.values ?? {};

  return (
    <>
      <div className={styles.groups}>
        {groups.map((group) => (
          <section key={group.id}>
            <h3 className={styles.groupTitle}>
              {group.icon && <span aria-hidden="true">{group.icon} </span>}
              {group.name}
            </h3>

            <ul className={styles.tiles}>
              {group.categories.map((category) => (
                <li key={category.id}>
                  <button
                    type="button"
                    className={styles.tile}
                    onClick={() => open(category)}
                  >
                    {category.name}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <dialog
        ref={dialogRef}
        className={styles.dialog}
        aria-labelledby="expense-dialog-title"
        onClick={(event) => {
          // Клік по підложці закриває вікно
          if (event.target === event.currentTarget) {
            close();
          }
        }}
      >
        <form
          key={selected?.id}
          ref={formRef}
          action={formAction}
          className={styles.form}
          noValidate
        >
          <h2 id="expense-dialog-title" className={styles.dialogTitle}>
            {selected?.name}
          </h2>

          <input type="hidden" name="categoryId" value={selected?.id ?? ""} />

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
            max={today}
            defaultValue={values.date ?? today}
            error={errors.date?.[0]}
            required
          />

          <CommentField
            defaultValue={values.comment}
            error={errors.comment?.[0]}
          />

          {state.error && (
            <p role="alert" className={styles.error}>
              {state.error}
            </p>
          )}

          <div className={styles.actions}>
            <Button type="button" variant="secondary" onClick={close}>
              Скасувати
            </Button>

            <Button type="submit" disabled={pending}>
              Зберегти
            </Button>
          </div>
        </form>
      </dialog>
    </>
  );
}
