import { getTranslations } from "next-intl/server";
import {
  addGroupAction,
  removeGroupAction,
  updateGroupAction,
} from "@/actions/settings";
import IconPicker from "@/components/forms/IconPicker/IconPicker";
import IdForm from "@/components/forms/IdForm/IdForm";
import SheetForm from "@/components/forms/SheetForm/SheetForm";
import Field from "@/components/ui/Field/Field";
import type { SettingsGroup } from "@/lib/data/settings";

type GroupSheetProps = {
  // Без розділу — кнопка "Новий розділ"
  group?: SettingsGroup;
};

// Розділ як екран "Розділ" у застосунку: назва, іконка, видалення чи приховування
export default async function GroupSheet({ group }: GroupSheetProps) {
  const [t, tc] = await Promise.all([
    getTranslations("settings.groupForm"),
    getTranslations("common"),
  ]);

  return (
    <SheetForm
      trigger={
        group
          ? {
              kind: "row",
              title: `${group.icon ? `${group.icon} ` : ""}${group.name}`,
              strong: true,
            }
          : { kind: "button", label: t("newTitle") }
      }
      title={group ? t("title") : t("newTitle")}
      action={group ? updateGroupAction : addGroupAction}
      hidden={group ? { id: group.id } : undefined}
      submitLabel={tc("save")}
      closeLabel={tc("close")}
      extra={
        group && (
          // Розділ із витратами лише ховається, щоб не зламати історію
          <IdForm
            action={removeGroupAction}
            id={group.id}
            label={group.isUsed ? t("hideButton") : t("deleteButton")}
            variant="danger"
            confirm={{
              title: group.isUsed ? t("hideTitle") : t("deleteTitle"),
              text: group.isUsed ? t("hideText") : t("deleteText"),
              confirm: group.isUsed ? tc("hide") : tc("delete"),
              cancel: tc("cancel"),
            }}
          />
        )
      }
    >
      <Field
        label={t("nameLabel")}
        hideLabel
        id={`group-${group?.id ?? "new"}-name`}
        name="name"
        maxLength={50}
        autoComplete="off"
        placeholder={t("namePlaceholder")}
        defaultValue={group?.name}
        required
      />

      <IconPicker
        defaultValue={group?.icon ?? ""}
        legend={t("icon")}
        noIconLabel={t("noIcon")}
      />
    </SheetForm>
  );
}
