"use client";

import { useTransition } from "react";
import { useLocale } from "next-intl";
import { setLocale } from "@/actions/locale";
import styles from "./LanguageForm.module.css";

// Назви мов завжди своєю мовою, щоб їх легко було знайти
const LANGUAGES = [
  { id: "uk", label: "Українська" },
  { id: "en", label: "English" },
] as const;

// Перемикач мови плашками, як у застосунку
export function LanguageForm() {
  const locale = useLocale();
  const [isPending, startTransition] = useTransition();

  return (
    <div className={styles.row} role="radiogroup">
      {LANGUAGES.map((language) => (
        <button
          key={language.id}
          type="button"
          role="radio"
          aria-checked={locale === language.id}
          lang={language.id}
          className={styles.chip}
          disabled={isPending}
          onClick={() => startTransition(() => setLocale(language.id))}
        >
          {language.label}
        </button>
      ))}
    </div>
  );
}
