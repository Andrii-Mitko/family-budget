"use client";

import { useId, useRef } from "react";
import { Eye, EyeOff, Trash2 } from "lucide-react";
import Button from "@/components/ui/Button/Button";
import IconButton from "@/components/ui/IconButton/IconButton";
import styles from "./IdForm.module.css";

// trash — видалити, hide — приховати (є витрати), restore — показати знову
const icons = { trash: Trash2, hide: EyeOff, restore: Eye };

type ConfirmLabels = {
  title: string;
  text?: string;
  confirm: string;
  cancel: string;
};

type IdFormProps = {
  action: (formData: FormData) => Promise<void>;
  id: string;
  label: string;
  variant?: "primary" | "secondary" | "danger";
  hidden?: Record<string, string>;
  // Якщо задано, замість тексту показується іконка
  icon?: keyof typeof icons;
  size?: "md" | "sm";
  // Іконка без круглої підкладки
  bare?: boolean;
  // Якщо задано, перед відправкою форми показується вікно підтвердження
  confirm?: ConfirmLabels;
};

export default function IdForm({
  action,
  id,
  label,
  variant = "secondary",
  hidden,
  icon,
  size = "md",
  bare = false,
  confirm,
}: IdFormProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const Icon = icon ? icons[icon] : null;

  const open = (): void => dialogRef.current?.showModal();
  const close = (): void => dialogRef.current?.close();

  // Без confirm кнопка одразу відправляє форму, з confirm — відкриває вікно
  const triggerType = confirm ? "button" : "submit";
  const onTriggerClick = confirm ? open : undefined;

  const renderControl = () => {
    if (!Icon) {
      return (
        <Button
          type={triggerType}
          variant={variant}
          size="sm"
          onClick={onTriggerClick}
        >
          {label}
        </Button>
      );
    }

    if (bare) {
      return (
        <button
          type={triggerType}
          className={`${styles.bare} ${variant === "danger" ? styles.danger : ""}`}
          aria-label={label}
          title={label}
          onClick={onTriggerClick}
        >
          <Icon size={20} aria-hidden="true" />
        </button>
      );
    }

    return (
      <IconButton
        type={triggerType}
        label={label}
        size={size}
        variant={variant === "danger" ? "danger" : "ghost"}
        onClick={onTriggerClick}
      >
        <Icon size={18} aria-hidden="true" />
      </IconButton>
    );
  };

  return (
    <form action={action} onSubmit={close}>
      <input type="hidden" name="id" value={id} />

      {hidden &&
        Object.entries(hidden).map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}

      {renderControl()}

      {confirm && (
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
          <div className={styles.dialogBody}>
            <h2 id={titleId} className={styles.dialogTitle}>
              {confirm.title}
            </h2>

            {confirm.text && (
              <p className={styles.dialogText}>{confirm.text}</p>
            )}

            <div className={styles.dialogActions}>
              <Button type="button" variant="secondary" onClick={close}>
                {confirm.cancel}
              </Button>

              <Button type="submit" variant={variant}>
                {confirm.confirm}
              </Button>
            </div>
          </div>
        </dialog>
      )}
    </form>
  );
}
