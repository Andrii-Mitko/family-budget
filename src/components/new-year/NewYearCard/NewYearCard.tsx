"use client";

import { Snowflake } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCurrentMinute } from "@/hooks/useCurrentMinute";
import { getNewYear } from "@/lib/new-year";
import styles from "./NewYearCard.module.css";

type NewYearCardProps = {
  initialMinute: number;
};

// Відлік до Нового року, а з 1 січня — привітання
export default function NewYearCard({ initialMinute }: NewYearCardProps) {
  const t = useTranslations("home.newYear");
  const newYear = getNewYear(useCurrentMinute(initialMinute));

  if (!newYear) {
    return null;
  }

  if (newYear.kind === "greeting") {
    return (
      <section className={styles.card}>
        <Snowflake className={styles.icon} size={22} aria-hidden="true" />
        <div>
          <p className={styles.greeting}>
            {t("greeting", { year: String(newYear.year) })}
          </p>
          <p className={styles.wish}>{t("wish")}</p>
        </div>
      </section>
    );
  }

  const units = [
    { id: "days", value: newYear.days },
    { id: "hours", value: newYear.hours },
    { id: "minutes", value: newYear.minutes },
  ] as const;

  return (
    <section className={styles.card}>
      <Snowflake className={styles.icon} size={22} aria-hidden="true" />
      <p className={styles.title}>
        {t("title", { year: String(newYear.year) })}
      </p>

      <ul className={styles.units} role="timer">
        {units.map(({ id, value }) => (
          <li key={id} className={styles.unit}>
            <span className={styles.value}>{value}</span>{" "}
            <span className={styles.label}>{t(id, { count: value })}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
