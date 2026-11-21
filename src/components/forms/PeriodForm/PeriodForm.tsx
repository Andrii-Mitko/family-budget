"use client";

import { useActionState } from "react";
import { savePeriodAction } from "@/actions/settings";
import type { FormState } from "@/lib/form-state";
import Button from "@/components/ui/Button/Button";
import Field from "@/components/ui/Field/Field";
import styles from "../SettingsForm.module.css";

type PeriodFormProps = {
  startDate?: string;
  endDate?: string;
};

const initialState: FormState = {};

export default function PeriodForm({ startDate, endDate }: PeriodFormProps) {
  const [state, formAction, pending] = useActionState(
    savePeriodAction,
    initialState,
  );

  const errors = state.fieldErrors ?? {};
  const values = state.values ?? {};

  return (
    <form action={formAction} className={styles.form} noValidate>
      <div className={styles.rowWide}>
        <Field
          label="Початок періоду"
          name="startDate"
          type="date"
          defaultValue={values.startDate ?? startDate}
          error={errors.startDate?.[0]}
          required
        />

        <Field
          label="Кінець періоду"
          name="endDate"
          type="date"
          defaultValue={values.endDate ?? endDate}
          error={errors.endDate?.[0]}
          required
        />
      </div>

      {state.error && (
        <p role="alert" className={styles.error}>
          {state.error}
        </p>
      )}

      <Button type="submit" disabled={pending}>
        Зберегти період
      </Button>
    </form>
  );
}
