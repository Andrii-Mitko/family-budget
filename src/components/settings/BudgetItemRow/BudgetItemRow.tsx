"use client";

import { useActionState, useId, useState, type ReactNode } from "react";
import { Check, Pencil, X } from "lucide-react";
import { updateBudgetItemAction } from "@/actions/settings";
import Field from "@/components/ui/Field/Field";
import IconButton from "@/components/ui/IconButton/IconButton";
import ItemRow from "@/components/ui/ItemRow/ItemRow";
import type { FormState } from "@/lib/form-state";
import styles from "./BudgetItemRow.module.css";

type ItemAction = (
  prevState: FormState,
  formData: FormData,
) => Promise<FormState>;

type BudgetItemRowProps = {
  id: string;
  title: string;
  amount: number;
  amountLabel: string;
  // Кнопка видалення, зібрана на сервері
  actions: ReactNode;
  // За замовчуванням — поточні статті; для минулого місяця — правка знімка
  action?: ItemAction;
};

type EditFormProps = Pick<BudgetItemRowProps, "id" | "title" | "amount"> & {
  action: ItemAction;
  onClose: () => void;
};

const initialState: FormState = {};

function EditForm({ id, title, amount, action, onClose }: EditFormProps) {
  const uid = useId();

  // Форма закривається сама після успішного збереження
  const [state, formAction, pending] = useActionState(
    async (prevState: FormState, formData: FormData): Promise<FormState> => {
      const result = await action(prevState, formData);

      if (result.success) {
        onClose();
      }

      return result;
    },
    initialState,
  );

  const errors = state.fieldErrors ?? {};
  const values = state.values ?? {};

  return (
    <li className={styles.edit}>
      <form
        action={formAction}
        className={styles.form}
        noValidate
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            onClose();
          }
        }}
      >
        <input type="hidden" name="id" value={id} />

        <div className={styles.fields}>
          <Field
            label="Назва"
            name="title"
            id={`${uid}-title`}
            maxLength={100}
            autoComplete="off"
            defaultValue={values.title ?? title}
            error={errors.title?.[0]}
            autoFocus
            required
          />

          <Field
            label="Сума, ₴"
            name="amount"
            id={`${uid}-amount`}
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0.01"
            defaultValue={values.amount ?? amount}
            error={errors.amount?.[0]}
            required
          />
        </div>

        {state.error && (
          <p role="alert" className={styles.error}>
            {state.error}
          </p>
        )}

        <div className={styles.buttons}>
          <IconButton
            type="submit"
            label="Зберегти"
            variant="primary"
            disabled={pending}
          >
            <Check size={18} aria-hidden="true" />
          </IconButton>

          <IconButton label="Скасувати" onClick={onClose}>
            <X size={18} aria-hidden="true" />
          </IconButton>
        </div>
      </form>
    </li>
  );
}

export default function BudgetItemRow({
  id,
  title,
  amount,
  amountLabel,
  actions,
  action = updateBudgetItemAction,
}: BudgetItemRowProps) {
  const [isEditing, setIsEditing] = useState(false);

  if (isEditing) {
    return (
      <EditForm
        id={id}
        title={title}
        amount={amount}
        action={action}
        onClose={() => setIsEditing(false)}
      />
    );
  }

  return (
    <ItemRow title={title} meta={amountLabel}>
      <IconButton
        label={`Змінити «${title}»`}
        variant="ghost"
        size="sm"
        onClick={() => setIsEditing(true)}
      >
        <Pencil size={16} aria-hidden="true" />
      </IconButton>

      {actions}
    </ItemRow>
  );
}
