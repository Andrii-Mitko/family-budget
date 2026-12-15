import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import PageHeader from "@/components/layout/PageHeader/PageHeader";
import BudgetItemSheet from "@/components/settings/BudgetItemSheet/BudgetItemSheet";
import Card from "@/components/ui/Card/Card";
import RowList from "@/components/ui/RowList/RowList";
import { getIntlLocale } from "@/i18n/server";
import { getSettingsData } from "@/lib/data/settings";
import { canManageAdmins } from "@/lib/permissions";
import { requireUser } from "@/lib/session";
import styles from "./page.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("settings");

  return { title: `${t("pages.previous")} — Family Budget` };
}

// Постійні статті минулого місяця: змінює лише глава, залишок перераховується сам
export default async function PreviousMonthPage() {
  const [t, tc, user, locale] = await Promise.all([
    getTranslations("settings"),
    getTranslations("common"),
    requireUser(),
    getIntlLocale(),
  ]);

  if (!canManageAdmins(user.role)) {
    redirect("/menu");
  }

  const { previous } = await getSettingsData(user);

  const header = (
    <PageHeader
      title={t("pages.previous")}
      back={{ href: "/menu", label: tc("backMenu") }}
    />
  );

  if (!previous) {
    return (
      <>
        {header}
        <p className={styles.empty}>{t("previousEmpty")}</p>
      </>
    );
  }

  const month = new Intl.DateTimeFormat(locale, {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${previous.startDate}T12:00:00Z`));

  const sections = [
    {
      type: "income" as const,
      title: t("previousIncome"),
      items: previous.income,
    },
    { type: "fixed" as const, title: t("fixed"), items: previous.fixed },
  ];

  return (
    <>
      {header}

      <p className={styles.hint}>{t("previousHint", { month })}</p>

      <div className={styles.columns}>
        {sections.map((section) => (
          <Card key={section.type} title={section.title}>
            {section.items.length === 0 ? (
              <p className={styles.none}>{tc("none")}</p>
            ) : (
              <RowList>
                {section.items.map((item) => (
                  <li key={item.id}>
                    <BudgetItemSheet
                      mode="previous"
                      type={section.type}
                      item={item}
                      locale={locale}
                    />
                  </li>
                ))}
              </RowList>
            )}
          </Card>
        ))}
      </div>
    </>
  );
}
