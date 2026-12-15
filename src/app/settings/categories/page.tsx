import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { addGroupAction } from "@/actions/settings";
import IconPicker from "@/components/forms/IconPicker/IconPicker";
import PageHeader from "@/components/layout/PageHeader/PageHeader";
import AddInline from "@/components/settings/AddInline/AddInline";
import CategoryList from "@/components/settings/CategoryList/CategoryList";
import Card from "@/components/ui/Card/Card";
import { getSettingsData } from "@/lib/data/settings";
import { canManageSettings } from "@/lib/permissions";
import { requireUser } from "@/lib/session";
import styles from "./page.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("settings");

  return { title: `${t("pages.categories")} — Family Budget` };
}

// Розділи й категорії; змінюють глава й керуючі
export default async function CategoriesPage() {
  const [t, tc, user] = await Promise.all([
    getTranslations("settings"),
    getTranslations("common"),
    requireUser(),
  ]);

  if (!canManageSettings(user.role)) {
    redirect("/menu");
  }

  const { groups } = await getSettingsData(user);

  return (
    <>
      <PageHeader
        title={t("pages.categories")}
        back={{ href: "/menu", label: tc("backMenu") }}
      />

      <Card description={t("groupsText")}>
        <AddInline
          action={addGroupAction}
          variant="primary"
          buttonLabel={t("newGroup")}
          fieldLabel={t("newGroupLabel")}
          placeholder={t("newGroupPlaceholder")}
          submitLabel={t("addGroup")}
        >
          <IconPicker />
        </AddInline>
      </Card>

      {groups.length > 0 ? (
        <CategoryList groups={groups} />
      ) : (
        <p className={styles.empty}>{t("noGroups")}</p>
      )}
    </>
  );
}
