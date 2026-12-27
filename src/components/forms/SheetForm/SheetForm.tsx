"use client";

import {
  startTransition,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type ReactNode,
} from "react";
import { Bell, ChevronRight } from "lucide-react";
import Button from "@/components/ui/Button/Button";
import Sheet from "@/components/ui/Sheet/Sheet";
import type { FormState } from "@/lib/form-state";
import { useFormAction } from "@/hooks/useFormAction";
import styles from "./SheetForm.module.css";

// Чим відкривається вікно: рядок списку, посилання "+ Додати…" чи кнопка
export type SheetTrigger =
  | {
      kind: "row";
      title: string;
      value?: string;
      strong?: boolean;
      // Стан дрібним рядком під назвою: «Сплачено» чи «Ще не сплачено»
      status?: string;
      // Зелений стан
      isDone?: boolean;
      // Поруч зі станом, наприклад дата платежу
      note?: string;
      // Дзвіночок біля неї; текст — для читачів екрана
      reminderLabel?: string;
    }
  | { kind: "link"; label: string }
  | { kind: "button"; label: string };

type SheetFormProps = {
  trigger: SheetTrigger;
  title: string;
  // Пояснення над полями
  hint?: string;
  action: (prevState: FormState, formData: FormData) => Promise<FormState>;
  hidden?: Record<string, string>;
  // Колір рамок активних полів, як у статистиці; без нього — акцент
  tone?: string;
  submitLabel: string;
  closeLabel: string;
  // Поля форми, зібрані на сервері
  children: ReactNode;
  // Під формою: кнопка видалення чи приховування зі своїм підтвердженням
  extra?: ReactNode;
};

const initialState: FormState = {};

// Форма у вікні, як окремі екрани редагування в застосунку
export default function SheetForm({
  trigger,
  title,
  hint,
  action,
  hidden,
  tone,
  submitLabel,
  closeLabel,
  children,
  extra,
}: SheetFormProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  // Після успішного збереження вікно закривається само
  const [state, formAction, isPending] = useFormAction(
    async (prevState: FormState, formData: FormData): Promise<FormState> => {
      const result = await action(prevState, formData);

      if (result.success) {
        setIsOpen(false);
      }

      return result;
    },
    initialState,
  );
  // Відповідь, яку вже показували: після повторного відкриття старі помилки не видно
  const [seenState, setSeenState] = useState<FormState | null>(null);

  const open = () => {
    setSeenState(state);
    setIsOpen(true);
  };

  // Після закриття поля повертаються до збережених значень
  const close = () => {
    setIsOpen(false);
    formRef.current?.reset();
  };

  // Сама надсилаю дані: так React не очищує поля, якщо сервер повернув помилку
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
          <span className={styles.rowText}>
            <span
              className={
                trigger.strong
                  ? `${styles.rowTitle} ${styles.strong}`
                  : styles.rowTitle
              }
            >
              {trigger.title}
            </span>
            {(trigger.status || trigger.note) && (
              <span
                className={
                  trigger.isDone
                    ? `${styles.rowNote} ${styles.done}`
                    : styles.rowNote
                }
              >
                {trigger.status && (
                  <span className={styles.status}>{trigger.status}</span>
                )}
                {(trigger.note || trigger.reminderLabel) && (
                  <span className={styles.date}>
                    {trigger.note}
                    {trigger.reminderLabel && (
                      <Bell
                        size={13}
                        role="img"
                        aria-label={trigger.reminderLabel}
                      />
                    )}
                  </span>
                )}
              </span>
            )}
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

      <Sheet
        open={isOpen}
        onClose={close}
        title={title}
        closeLabel={closeLabel}
        hint={hint}
      >
        <form
          ref={formRef}
          className={styles.form}
          style={tone ? ({ "--field-tone": tone } as CSSProperties) : undefined}
          onSubmit={handleSubmit}
        >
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
      </Sheet>
    </>
  );
}
