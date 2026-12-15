import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import PageHeader from "@/components/layout/PageHeader/PageHeader";
import BudgetItemSheet from "@/components/settings/BudgetItemSheet/BudgetItemSheet";
import Card from "@/components/ui/Card/Card";
import RowList from "@/components/ui/RowList/RowList";
import { getIntlLocale } from "@/i18n/server";
import { getSettingsData, type SettingsItem } from "@/lib/data/settings";
import { formatCurrency } from "@/lib/format";
import { canManageAdmins } from "@/lib/permissions";
import { requireUser } from "@/lib/session";
import styles from "./page.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("settings");

  return { title: `${t("pages.budget")} — Family Budget` };
}

const sum = (items: SettingsItem[]): number =>
  items.reduce((total, item) => total + item.amount, 0);

// Постійні доходи й витрати поточного місяця; веде лише глава сім'ї
export default async function BudgetPage() {
  const [t, tc, user, locale] = await Promise.all([
    getTranslations("settings"),
    getTranslations("common"),
    requireUser(),
    getIntlLocale(),
  ]);

  if (!canManageAdmins(user.role)) {
    redirect("/menu");
  }

  const data = await getSettingsData(user);

  const sections = [
    {
      type: "income" as const,
      title: t("income"),
      description: t("incomeDescription", {
        total: formatCurrency(sum(data.income), locale),
      }),
      items: data.income,
    },
    {
      type: "fixed" as const,
      title: t("fixed"),
      description: t("fixedDescription", {
        total: formatCurrency(sum(data.fixed), locale),
      }),
      items: data.fixed,
    },
  ];

  return (
    <>
      <PageHeader
        title={t("pages.budget")}
        back={{ href: "/menu", label: tc("backMenu") }}
      />

      {/* Від 1024px — доходи й витрати поруч */}
      <div className={styles.columns}>
        {sections.map((section) => (
          <Card
            key={section.type}
            title={section.title}
            description={section.description}
          >
            {section.items.length > 0 && (
              <RowList>
                {section.items.map((item) => (
                  <li key={item.id}>
                    <BudgetItemSheet
                      mode="edit"
                      type={section.type}
                      item={item}
                      locale={locale}
                    />
                  </li>
                ))}
              </RowList>
            )}

            <BudgetItemSheet mode="add" type={section.type} locale={locale} />
          </Card>
        ))}
      </div>
    </>
  );
}
