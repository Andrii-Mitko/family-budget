"use client";

import {
  startTransition,
  useActionState,
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import { ChevronRight, X } from "lucide-react";
import Button from "@/components/ui/Button/Button";
import type { FormState } from "@/lib/form-state";
import styles from "./SheetForm.module.css";

// Чим відкривається вікно: рядок списку, посилання "+ Додати…" чи кнопка
export type SheetTrigger =
  | { kind: "row"; title: string; value?: string; strong?: boolean }
  | { kind: "link"; label: string }
  | { kind: "button"; label: string };

type SheetFormProps = {
  trigger: SheetTrigger;
  title: string;
  // Пояснення над полями
  hint?: string;
  action: (prevState: FormState, formData: FormData) => Promise<FormState>;
  hidden?: Record<string, string>;
  submitLabel: string;
  closeLabel: string;
  // Поля форми, зібрані на сервері
  children: ReactNode;
  // Під формою: кнопка видалення чи приховування зі своїм підтвердженням
  extra?: ReactNode;
};

const initialState: FormState = {};

// Форма у вікні, як окремі екрани редагування в застосунку:
// на телефоні виїжджає знизу, на ширших екранах стоїть по центру
export default function SheetForm({
  trigger,
  title,
  hint,
  action,
  hidden,
  submitLabel,
  closeLabel,
  children,
  extra,
}: SheetFormProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const titleId = useId();
  const [state, formAction, isPending] = useActionState(action, initialState);
  // Відповідь, яку вже показували: після повторного відкриття старі помилки не видно
  const [seenState, setSeenState] = useState<FormState | null>(null);

  useEffect(() => {
    if (state.success) {
      dialogRef.current?.close();
    }
  }, [state]);

  const open = () => {
    setSeenState(state);
    dialogRef.current?.showModal();
  };

  const close = () => dialogRef.current?.close();

  // Сама надсилаємо дані: так React не очищує поля, якщо сервер повернув помилку
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    startTransition(() => formAction(formData));
  };

  const isFresh = state !== seenState;
  const messages = isFresh
    ? [
        ...(state.error ? [state.error] : []),
        ...Object.values(state.fieldErrors ?? {}).flatMap(
          (errors) => errors ?? [],
        ),
      ]
    : [];

  return (
    <>
      {trigger.kind === "row" && (
        <button type="button" className={styles.row} onClick={open}>
          <span
            className={
              trigger.strong
                ? `${styles.rowTitle} ${styles.strong}`
                : styles.rowTitle
            }
          >
            {trigger.title}
          </span>
          {trigger.value && (
            <span className={styles.rowValue}>{trigger.value}</span>
          )}
          <ChevronRight
            size={18}
            className={styles.chevron}
            aria-hidden="true"
          />
        </button>
      )}

      {trigger.kind === "link" && (
        <button type="button" className={styles.link} onClick={open}>
          {trigger.label}
        </button>
      )}

      {trigger.kind === "button" && (
        <Button type="button" className={styles.wide} onClick={open}>
          {trigger.label}
        </Button>
      )}

      <dialog
        ref={dialogRef}
        className={styles.sheet}
        aria-labelledby={titleId}
        // Після закриття поля повертаються до збережених значень
        onClose={() => formRef.current?.reset()}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            close();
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
              onClick={close}
            >
              <X size={20} aria-hidden="true" />
            </button>
          </header>

          {hint && <p className={styles.hint}>{hint}</p>}

          <form ref={formRef} className={styles.form} onSubmit={handleSubmit}>
            {hidden &&
              Object.entries(hidden).map(([name, value]) => (
                <input key={name} type="hidden" name={name} value={value} />
              ))}

            {children}

            {messages.length > 0 && (
              <p className={styles.error} role="alert">
                {messages.join(" ")}
              </p>
            )}

            <Button type="submit" className={styles.wide} disabled={isPending}>
              {submitLabel}
            </Button>
          </form>

          {extra && <div className={styles.extra}>{extra}</div>}
        </div>
      </dialog>
    </>
  );
}
