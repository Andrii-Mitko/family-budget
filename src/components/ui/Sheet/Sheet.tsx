"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import styles from "./Sheet.module.css";

type SheetProps = {
  open: boolean;
  // Викликається на будь-яке закриття: хрестик, Esc, клік повз вікно
  onClose: () => void;
  title: string;
  closeLabel: string;
  // Пояснення під заголовком
  hint?: string;
  children: ReactNode;
};

// Вікно як окремий екран у застосунку: на телефоні виїжджає знизу,
// на ширших екранах стоїть по центру
export default function Sheet({
  open,
  onClose,
  title,
  closeLabel,
  hint,
  children,
}: SheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;

    if (open && !dialog?.open) {
      dialog?.showModal();
    }

    if (!open && dialog?.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className={styles.sheet}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className={styles.body}>
        <header className={styles.header}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          <button
            type="button"
            className={styles.close}
            aria-label={closeLabel}
            onClick={onClose}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>

        {hint && <p className={styles.hint}>{hint}</p>}

        {children}
      </div>
    </dialog>
  );
}
