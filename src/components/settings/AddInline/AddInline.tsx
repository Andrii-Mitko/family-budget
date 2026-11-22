"use client";

import { useState, type ReactNode } from "react";
import { Plus } from "lucide-react";
import InlineForm from "@/components/forms/InlineForm/InlineForm";
import Button from "@/components/ui/Button/Button";
import type { FormState } from "@/lib/form-state";
import styles from "./AddInline.module.css";

type AddInlineProps = {
  action: (prevState: FormState, formData: FormData) => Promise<FormState>;
  hidden?: Record<string, string>;
  buttonLabel: string;
  fieldLabel: string;
  placeholder: string;
  submitLabel: string;
  variant?: "dashed" | "primary";
  children?: ReactNode;
};

export default function AddInline({
  action,
  hidden,
  buttonLabel,
  fieldLabel,
  placeholder,
  submitLabel,
  variant = "dashed",
  children,
}: AddInlineProps) {
  const [isOpen, setIsOpen] = useState(false);

  if (isOpen) {
    return (
      <InlineForm
        action={action}
        hidden={hidden}
        label={fieldLabel}
        placeholder={placeholder}
        submitLabel={submitLabel}
        onClose={() => setIsOpen(false)}
      >
        {children}
      </InlineForm>
    );
  }

  if (variant === "primary") {
    return (
      <Button
        type="button"
        className={styles.primary}
        onClick={() => setIsOpen(true)}
      >
        <Plus size={18} aria-hidden="true" />
        {buttonLabel}
      </Button>
    );
  }

  return (
    <button
      type="button"
      className={styles.dashed}
      onClick={() => setIsOpen(true)}
    >
      <Plus size={18} aria-hidden="true" />
      {buttonLabel}
    </button>
  );
}
