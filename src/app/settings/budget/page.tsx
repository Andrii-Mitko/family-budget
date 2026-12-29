import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import PageHeader from "@/components/layout/PageHeader/PageHeader";
import BudgetItemSheet from "@/components/settings/BudgetItemSheet/BudgetItemSheet";
import CarryoverRow from "@/components/settings/CarryoverRow/CarryoverRow";
import Card from "@/components/ui/Card/Card";
import RowList from "@/components/ui/RowList/RowList";
import { intlLocales } from "@/i18n/config";
import { getAppLocale } from "@/i18n/server";
import { getIncomeOverview, isNewIncome } from "@/lib/data/income";
import { getSettingsData, type SettingsItem } from "@/lib/data/settings";
import { formatCurrency } from "@/lib/format";
import { canManageAdmins } from "@/lib/permissions";
import { requireUser } from "@/lib/session";
import styles from "./page.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("settings");

  return { title: `${t("pages.budget")} — Family Budget` };
}

const sum = (items: Pick<SettingsItem, "amount">[]): number =>
  items.reduce((total, item) => total + item.amount, 0);

// Постійні доходи й витрати поточного місяця; веде лише глава сім'ї
export default async function BudgetPage() {
  const [t, tc, user, appLocale] = await Promise.all([
    getTranslations("settings"),
    getTranslations("common"),
    requireUser(),
    getAppLocale(),
  ]);
  const locale = intlLocales[appLocale];

  if (!canManageAdmins(user.role)) {
    redirect("/menu");
  }

  const [data, income] = await Promise.all([
    getSettingsData(user),
    getIncomeOverview(user, { locale: appLocale }),
  ]);

  // "Залишок з листопада": рахує система, щомісяця він замінюється новим
  const carryovers = income.entries.filter((entry) => !isNewIncome(entry));

  const sections = [
    {
      type: "income" as const,
      title: t("income"),
      description: t("incomeDescription", {
        total: formatCurrency(sum([...data.income, ...carryovers]), locale),
      }),
      items: data.income,
      carryovers,
    },
    {
      type: "fixed" as const,
      title: t("fixed"),
      description: t("fixedDescription", {
        total: formatCurrency(sum(data.fixed), locale),
      }),
      items: data.fixed,
      carryovers: [],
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
            {section.items.length + section.carryovers.length > 0 && (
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

                {section.carryovers.map((entry) => (
                  <CarryoverRow
                    key={entry.id}
                    entry={entry}
                    locale={locale}
                    hasIcon
                  />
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
