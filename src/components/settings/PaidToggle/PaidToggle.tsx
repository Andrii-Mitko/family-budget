"use client";

import { startTransition, useOptimistic } from "react";
import { Check } from "lucide-react";
import { useTranslations } from "next-intl";
import { setBudgetItemPaidAction } from "@/actions/settings";
import { showToast } from "@/lib/toast";
import styles from "./PaidToggle.module.css";

type PaidToggleProps = {
  id: string;
  isPaid: boolean;
  // Назва дії для читачів екрана: "Позначити сплаченою: Квартплата"
  label: string;
};

// Кругла позначка «Сплачено» перед рядком статті. Міняється одразу,
// а якщо сервер не зберіг, повертається назад з повідомленням
export default function PaidToggle({ id, isPaid, label }: PaidToggleProps) {
  const t = useTranslations("errors");
  const [shown, setShown] = useOptimistic(isPaid);

  const toggle = () =>
    startTransition(async () => {
      setShown(!shown);

      const isSaved = await setBudgetItemPaidAction(id, !shown).catch(
        () => false,
      );

      if (!isSaved) {
        showToast(t("saveFailed"));
      }
    });

  return (
    <button
      type="button"
      className={styles.toggle}
      aria-pressed={shown}
      aria-label={label}
      title={label}
      onClick={toggle}
    >
      <span className={styles.circle}>
        <Check
          size={16}
          strokeWidth={3}
          className={styles.check}
          aria-hidden="true"
        />
      </span>
    </button>
  );
}
