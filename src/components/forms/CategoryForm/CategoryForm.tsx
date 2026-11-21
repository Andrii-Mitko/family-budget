"use client";

import { useActionState } from "react";
import { addCategoryAction } from "@/actions/settings";
import type { FormState } from "@/lib/form-state";
import Button from "@/components/ui/Button/Button";
import Field from "@/components/ui/Field/Field";
import styles from "../SettingsForm.module.css";

const initialState: FormState = {};

export default function CategoryForm() {
  const [state, formAction, pending] = useActionState(
    addCategoryAction,
    initialState,
  );

  const errors = state.fieldErrors ?? {};
  const values = state.values ?? {};

  return (
    <form action={formAction} className={styles.form} noValidate>
      <Field
        label="Нова категорія"
        name="name"
        defaultValue={values.name}
        error={errors.name?.[0]}
        required
      />

      {state.error && (
        <p role="alert" className={styles.error}>
          {state.error}
        </p>
      )}

      <Button type="submit" variant="secondary" disabled={pending}>
        Додати
      </Button>
    </form>
  );
}
