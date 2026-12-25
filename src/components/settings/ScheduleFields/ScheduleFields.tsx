import { Bell } from "lucide-react";
import { getTranslations } from "next-intl/server";
import {
  clampDay,
  getItemDate,
  getLastDay,
  type BudgetSchedule,
} from "@/lib/budget-schedule";
import { formatLongDate, getTodayIso } from "@/lib/format";
import { toMonthKey } from "@/lib/period";
import styles from "./ScheduleFields.module.css";

type ScheduleFieldsProps = {
  // Префікс id полів: вікон на сторінці кілька
  id: string;
  type: "income" | "fixed";
  // Без статті — нова: дату вимкнено, число сьогоднішнє
  schedule?: BudgetSchedule;
  locale: string;
};

// Дата й нагадування статті. Змінити можна лише число: місяць і рік поточні.
// Поля звичайні, без стану: приховує й показує їх CSS за перемикачем
export default async function ScheduleFields({
  id,
  type,
  schedule,
  locale,
}: ScheduleFieldsProps) {
  const t = await getTranslations("settings.item");

  const today = getTodayIso();
  const month = toMonthKey(today);
  const selected = schedule?.day
    ? clampDay(schedule.day, month)
    : Number(today.slice(8));
  const days = Array.from({ length: getLastDay(month) }, (_, i) => i + 1);

  return (
    <fieldset className={styles.schedule}>
      <label className={styles.row}>
        <span className={styles.label}>{t("schedule.date")}</span>
        <input
          className={styles.switch}
          type="checkbox"
          role="switch"
          name="hasDate"
          defaultChecked={Boolean(schedule?.day)}
        />
      </label>

      <div className={styles.details}>
        <label className={styles.row} htmlFor={`${id}-day`}>
          <span className={styles.label}>{t("schedule.dayLabel")}</span>
          {/* key: після збереження select сам не підхоплює нове defaultValue */}
          <select
            key={selected}
            id={`${id}-day`}
            className={styles.select}
            name="day"
            defaultValue={selected}
          >
            {days.map((day) => (
              <option key={day} value={day}>
                {formatLongDate(getItemDate(day, month), locale)}
              </option>
            ))}
          </select>
        </label>

        <div
          className={styles.remind}
          role="group"
          aria-labelledby={`${id}-remind`}
        >
          <p id={`${id}-remind`} className={styles.remindTitle}>
            <Bell size={18} className={styles.bell} aria-hidden="true" />
            {t("schedule.remindTitle")}
          </p>

          <label className={styles.option}>
            <input
              className={styles.checkbox}
              type="checkbox"
              name="remindApp"
              defaultChecked={schedule?.remindApp}
            />
            {t("schedule.remindApp")}
          </label>

          <label className={styles.option}>
            <input
              className={styles.checkbox}
              type="checkbox"
              name="remindEmail"
              defaultChecked={schedule?.remindEmail}
            />
            {t("schedule.remindEmail")}
          </label>
        </div>

        <p className={styles.hint}>
          {t("schedule.hint", { paid: t(`paid.${type}`) })}
        </p>
      </div>
    </fieldset>
  );
}
