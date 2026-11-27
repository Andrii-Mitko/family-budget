"use client";

import { useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { setLocale } from "@/actions/locale";
import styles from "./LanguageForm.module.css";

export function LanguageForm() {
  const t = useTranslations("profile");
  const locale = useLocale();
  const [isPending, startTransition] = useTransition();

  return (
    <label className={styles.label}>
      <span>{t("language")}</span>
      <select
        className={styles.select}
        value={locale}
        disabled={isPending}
        onChange={(event) => {
          const next = event.target.value;
          startTransition(() => setLocale(next));
        }}
      >
        <option value="uk">Українська</option>
        <option value="en">English</option>
      </select>
    </label>
  );
}
