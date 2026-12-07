"use client";

import { useEffect, useId, useRef, useState } from "react";
import { MessageSquarePlus } from "lucide-react";
import { useTranslations } from "next-intl";
import { COMMENT_MAX_LENGTH } from "@/lib/comment";
import styles from "./CommentField.module.css";

type CommentFieldProps = {
  defaultValue?: string | null;
  error?: string;
};

// Згорнуте за замовчуванням, щоб не заважати швидкому введенню суми
export default function CommentField({
  defaultValue,
  error,
}: CommentFieldProps) {
  const t = useTranslations("comment");
  const id = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const initial = defaultValue ?? "";

  const [isOpen, setIsOpen] = useState(initial.length > 0 || Boolean(error));
  const [length, setLength] = useState(initial.length);

  // Після успішного збереження форма скидається: повертаємо поле в початковий стан
  useEffect(() => {
    const form = rootRef.current?.closest("form");

    if (!form) {
      return;
    }

    const handleReset = (): void => {
      setIsOpen(initial.length > 0);
      setLength(initial.length);
    };

    form.addEventListener("reset", handleReset);

    return () => form.removeEventListener("reset", handleReset);
  }, [initial]);

  return (
    <div ref={rootRef}>
      {isOpen ? (
        <div className={styles.field}>
          <div className={styles.head}>
            <label htmlFor={id} className={styles.label}>
              {t("label")}
            </label>
            <span className={styles.counter}>
              {length}/{COMMENT_MAX_LENGTH}
            </span>
          </div>

          <textarea
            id={id}
            name="comment"
            rows={2}
            maxLength={COMMENT_MAX_LENGTH}
            placeholder={t("placeholder")}
            defaultValue={initial}
            // Фокус, лише коли поле відкрили кнопкою
            autoFocus={initial.length === 0}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${id}-error` : undefined}
            className={styles.textarea}
            onInput={(event) => setLength(event.currentTarget.value.length)}
          />

          {error && (
            <p id={`${id}-error`} role="alert" className={styles.error}>
              {error}
            </p>
          )}
        </div>
      ) : (
        <button
          type="button"
          className={styles.toggle}
          onClick={() => setIsOpen(true)}
        >
          <MessageSquarePlus size={16} aria-hidden="true" />
          {t("add")}
        </button>
      )}
    </div>
  );
}
