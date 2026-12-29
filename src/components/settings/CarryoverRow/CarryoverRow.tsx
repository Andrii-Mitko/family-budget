import { getTranslations } from "next-intl/server";
import { RefreshCw } from "lucide-react";
import { deleteIncomeEntryAction } from "@/actions/income";
import IdForm from "@/components/forms/IdForm/IdForm";
import type { IncomeEntryRow } from "@/lib/data/income";
import { formatCurrency } from "@/lib/format";
import styles from "./CarryoverRow.module.css";

type CarryoverRowProps = {
  entry: IncomeEntryRow;
  locale: string;
  // Значок там, де в інших рядків списку кругла позначка
  hasIcon?: boolean;
};

// "Залишок з листопада" серед постійних доходів: суму рахує система,
// тому рядок не відкриває форму, його можна лише видалити
export default async function CarryoverRow({
  entry,
  locale,
  hasIcon = false,
}: CarryoverRowProps) {
  const [t, tc] = await Promise.all([
    getTranslations("income"),
    getTranslations("common"),
  ]);
  const amount = formatCurrency(entry.amount, locale);

  return (
    <li className={styles.row}>
      {hasIcon && (
        <span className={styles.icon}>
          <RefreshCw size={18} aria-hidden="true" />
        </span>
      )}

      <span className={styles.text}>
        <span className={styles.title}>{entry.title}</span>
        <span className={styles.note}>{t("automatic")}</span>
      </span>

      <span
        className={
          entry.carryover === "deficit"
            ? `${styles.amount} ${styles.negative}`
            : styles.amount
        }
      >
        {amount}
      </span>

      {entry.canDelete && (
        <div className={styles.delete}>
          <IdForm
            action={deleteIncomeEntryAction}
            id={entry.id}
            label={tc("delete")}
            variant="danger"
            icon="trash"
            bare
            confirm={{
              title: t("deleteTitle"),
              text: `${entry.title} · ${amount}`,
              confirm: tc("delete"),
              cancel: tc("cancel"),
            }}
          />
        </div>
      )}
    </li>
  );
}
