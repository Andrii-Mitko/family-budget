import { getTranslations } from "next-intl/server";
import {
  addBudgetItemAction,
  deleteBudgetItemAction,
  updateBudgetItemAction,
  updatePreviousItemAction,
} from "@/actions/settings";
import AmountField from "@/components/forms/AmountField/AmountField";
import IdForm from "@/components/forms/IdForm/IdForm";
import SheetForm from "@/components/forms/SheetForm/SheetForm";
import PaidToggle from "@/components/settings/PaidToggle/PaidToggle";
import ScheduleFields from "@/components/settings/ScheduleFields/ScheduleFields";
import Field from "@/components/ui/Field/Field";
import { getItemDate, isPaid } from "@/lib/budget-schedule";
import type { BudgetRow, SettingsItem } from "@/lib/data/settings";
import {
  formatCurrency,
  formatDate,
  formatLongDate,
  getTodayIso,
} from "@/lib/format";
import { FIXED_COLOR, INCOME_COLOR } from "@/lib/group-colors";
import { toMonthKey } from "@/lib/period";
import styles from "./BudgetItemSheet.module.css";

type ItemType = "income" | "fixed";

type BudgetItemSheetProps =
  | { mode: "add"; type: ItemType; locale: string }
  | { mode: "edit"; type: ItemType; item: BudgetRow; locale: string }
  // Знімок минулого місяця: лише назва й сума
  | { mode: "previous"; type: ItemType; item: SettingsItem; locale: string };

// Постійна стаття як у застосунку: рядок "назва — сума ›", тап відкриває форму
export default async function BudgetItemSheet(props: BudgetItemSheetProps) {
  const [t, tc] = await Promise.all([
    getTranslations("settings"),
    getTranslations("common"),
  ]);
  const { mode, type, locale } = props;
  const item = props.mode === "add" ? null : props.item;
  const current = props.mode === "edit" ? props.item : null;
  const month = toMonthKey(getTodayIso());
  const fieldId = `${mode}-${type}-${item?.id ?? "new"}`;

  const action =
    mode === "add"
      ? addBudgetItemAction
      : mode === "previous"
        ? updatePreviousItemAction
        : updateBudgetItemAction;

  const isDone = current !== null && isPaid(current.paidMonth, month);
  const date = current?.day ? getItemDate(current.day, month) : null;
  // "10 січня 2027 року", а після позначки коротше: "Сплачено · 10.01.2027"
  const note = isDone
    ? [t(`item.paid.${type}`), date && formatDate(date, locale)]
        .filter(Boolean)
        .join(" · ")
    : date && formatLongDate(date, locale);
  // Сплачена стаття вже не нагадає, тож і дзвіночка немає
  const hasReminder =
    !isDone && Boolean(current?.remindApp || current?.remindEmail);

  const sheet = (
    <SheetForm
      trigger={
        item
          ? {
              kind: "row",
              title: item.title,
              value: formatCurrency(item.amount, locale),
              note: note ?? undefined,
              isNoteDone: isDone,
              reminderLabel: hasReminder ? t("item.reminderOn") : undefined,
            }
          : {
              kind: "link",
              label: type === "income" ? t("addIncomeLink") : t("addFixedLink"),
            }
      }
      title={t(`item.titles.${mode}.${type}`)}
      hint={mode === "previous" ? t("item.previousHint") : undefined}
      action={action}
      hidden={item ? { id: item.id } : { type }}
      tone={type === "income" ? INCOME_COLOR : FIXED_COLOR}
      submitLabel={tc("save")}
      closeLabel={tc("close")}
      extra={
        item &&
        mode === "edit" && (
          <IdForm
            action={deleteBudgetItemAction}
            id={item.id}
            label={tc("delete")}
            variant="danger"
            confirm={{
              title: t("deleteItemTitle"),
              text: t("item.deleteText"),
              confirm: tc("delete"),
              cancel: tc("cancel"),
            }}
          />
        )
      }
    >
      <AmountField
        label={t("item.amountLabel")}
        defaultValue={item ? String(item.amount) : undefined}
      />

      <Field
        label={t("itemTitle")}
        hideLabel
        id={`${fieldId}-title`}
        name="title"
        maxLength={100}
        autoComplete="off"
        placeholder={t(`item.placeholders.${type}`)}
        defaultValue={item?.title}
        required
      />

      {mode !== "previous" && (
        <ScheduleFields
          id={fieldId}
          type={type}
          schedule={current ?? undefined}
          locale={locale}
        />
      )}
    </SheetForm>
  );

  if (!current) {
    return sheet;
  }

  return (
    <div className={styles.item}>
      <PaidToggle
        id={current.id}
        isPaid={isDone}
        label={t(`item.markPaid.${type}`, { title: current.title })}
      />
      {sheet}
    </div>
  );
}
