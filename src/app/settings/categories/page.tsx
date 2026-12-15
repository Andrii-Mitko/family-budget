import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { restoreCategoryAction, restoreGroupAction } from "@/actions/settings";
import IdForm from "@/components/forms/IdForm/IdForm";
import PageHeader from "@/components/layout/PageHeader/PageHeader";
import CategorySheet from "@/components/settings/CategorySheet/CategorySheet";
import GroupSheet from "@/components/settings/GroupSheet/GroupSheet";
import Card from "@/components/ui/Card/Card";
import RowList from "@/components/ui/RowList/RowList";
import { getSettingsData } from "@/lib/data/settings";
import { canManageSettings } from "@/lib/permissions";
import { requireUser } from "@/lib/session";
import styles from "./page.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("settings");

  return { title: `${t("pages.categories")} — Family Budget` };
}

// Розділи й категорії як у застосунку; змінюють глава й керуючі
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

  // Приховане не редагується: лише видно назву й кнопку "Повернути"
  const renderHidden = (
    title: string,
    restore: (formData: FormData) => Promise<void>,
    id: string,
    strong = false,
  ) => (
    <div className={styles.hidden}>
      <span
        className={
          strong ? `${styles.hiddenName} ${styles.strong}` : styles.hiddenName
        }
      >
        {title}
      </span>
      <span className={styles.badge}>{t("hiddenBadge")}</span>
      <IdForm action={restore} id={id} label={tc("restore")} />
    </div>
  );

  return (
    <>
      <PageHeader
        title={t("pages.categories")}
        back={{ href: "/menu", label: tc("backMenu") }}
      />

      <GroupSheet />

      <p className={styles.hint}>{t("categoriesHint")}</p>

      {groups.length === 0 && <p className={styles.empty}>{t("noGroups")}</p>}

      {/* Від 1024px — розділи у дві колонки */}
      <div className={styles.groups}>
        {groups.map((group) => (
          <div
            key={group.id}
            className={group.isHidden ? styles.hiddenCard : undefined}
          >
            <Card>
              <RowList>
                <li>
                  {group.isHidden ? (
                    renderHidden(
                      `${group.icon ? `${group.icon} ` : ""}${group.name}`,
                      restoreGroupAction,
                      group.id,
                      true,
                    )
                  ) : (
                    <GroupSheet group={group} />
                  )}
                </li>

                {group.categories.map((category) => (
                  <li key={category.id}>
                    {category.isHidden ? (
                      renderHidden(
                        category.name,
                        restoreCategoryAction,
                        category.id,
                      )
                    ) : (
                      <CategorySheet group={group} category={category} />
                    )}
                  </li>
                ))}
              </RowList>

              {!group.isHidden && <CategorySheet group={group} />}
            </Card>
          </div>
        ))}
      </div>
    </>
  );
}
