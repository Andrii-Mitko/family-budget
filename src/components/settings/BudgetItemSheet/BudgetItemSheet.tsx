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
import Field from "@/components/ui/Field/Field";
import type { SettingsItem } from "@/lib/data/settings";
import { formatCurrency } from "@/lib/format";

type ItemType = "income" | "fixed";

type BudgetItemSheetProps =
  | { mode: "add"; type: ItemType; locale: string }
  | {
      // edit — поточна стаття, previous — знімок минулого місяця
      mode: "edit" | "previous";
      type: ItemType;
      item: SettingsItem;
      locale: string;
    };

// Постійна стаття як у застосунку: рядок "назва — сума ›", тап відкриває форму
export default async function BudgetItemSheet(props: BudgetItemSheetProps) {
  const [t, tc] = await Promise.all([
    getTranslations("settings"),
    getTranslations("common"),
  ]);
  const { mode, type, locale } = props;
  const item = props.mode === "add" ? null : props.item;
  const fieldId = `${mode}-${type}-${item?.id ?? "new"}`;

  const action =
    mode === "add"
      ? addBudgetItemAction
      : mode === "previous"
        ? updatePreviousItemAction
        : updateBudgetItemAction;

  return (
    <SheetForm
      trigger={
        item
          ? {
              kind: "row",
              title: item.title,
              value: formatCurrency(item.amount, locale),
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
    </SheetForm>
  );
}
