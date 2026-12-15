import { getTranslations } from "next-intl/server";
import {
  addCategoryAction,
  removeCategoryAction,
  renameCategoryAction,
} from "@/actions/settings";
import IdForm from "@/components/forms/IdForm/IdForm";
import SheetForm from "@/components/forms/SheetForm/SheetForm";
import Field from "@/components/ui/Field/Field";
import type { SettingsCategory, SettingsGroup } from "@/lib/data/settings";

type CategorySheetProps = {
  group: SettingsGroup;
  // Без категорії — посилання "+ Додати категорію"
  category?: SettingsCategory;
};

// Категорія як екран "Категорія" у застосунку: назва, видалення чи приховування
export default async function CategorySheet({
  group,
  category,
}: CategorySheetProps) {
  const [t, ts, tc] = await Promise.all([
    getTranslations("settings.categoryForm"),
    getTranslations("settings"),
    getTranslations("common"),
  ]);

  return (
    <SheetForm
      trigger={
        category
          ? { kind: "row", title: category.name }
          : { kind: "link", label: ts("addCategoryLink") }
      }
      title={category ? t("title") : t("newTitle")}
      hint={t("group", { name: group.name })}
      action={category ? renameCategoryAction : addCategoryAction}
      hidden={category ? { id: category.id } : { groupId: group.id }}
      submitLabel={tc("save")}
      closeLabel={tc("close")}
      extra={
        category && (
          <IdForm
            action={removeCategoryAction}
            id={category.id}
            label={category.isUsed ? t("hideButton") : t("deleteButton")}
            variant="danger"
            confirm={{
              title: category.isUsed ? t("hideTitle") : t("deleteTitle"),
              text: category.isUsed ? t("hideText") : t("deleteText"),
              confirm: category.isUsed ? tc("hide") : tc("delete"),
              cancel: tc("cancel"),
            }}
          />
        )
      }
    >
      <Field
        label={t("nameLabel")}
        hideLabel
        id={`category-${category?.id ?? `new-${group.id}`}-name`}
        name="name"
        maxLength={50}
        autoComplete="off"
        placeholder={t("namePlaceholder")}
        defaultValue={category?.name}
        required
      />
    </SheetForm>
  );
}
