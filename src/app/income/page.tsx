import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import IncomeForm from "@/components/forms/IncomeForm/IncomeForm";
import PageHeader from "@/components/layout/PageHeader/PageHeader";
import IncomeList from "@/components/income/IncomeList/IncomeList";
import Section from "@/components/ui/Section/Section";
import { getIntlLocale } from "@/i18n/server";
import { getIncomeOverview, isNewIncome } from "@/lib/data/income";
import { formatCurrency, getTodayIso } from "@/lib/format";
import { requireUser } from "@/lib/session";

import styles from "./page.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("income");

  return { title: `${t("metaTitle")} — Family Budget` };
}

export default async function IncomePage() {
  const [t, locale, user] = await Promise.all([
    getTranslations("income"),
    getIntlLocale(),
    requireUser(),
  ]);
  const overview = await getIncomeOverview(user);

  const today = getTodayIso();
  const todayEntries = overview.entries.filter((entry) => entry.date === today);
  const todayTotal = todayEntries
    .filter(isNewIncome)
    .reduce((sum, entry) => sum + entry.amount, 0);

  return (
    <main className={styles.main}>
      <div className="container">
        <PageHeader title={t("title")} />

        <div className={styles.grid}>
          <Section title={t("addTitle")}>
            <IncomeForm suggestions={overview.suggestions} today={today} />
          </Section>

          <Section
            title={t("todayTitle")}
            description={t("todayDescription", {
              total: formatCurrency(todayTotal, locale),
            })}
          >
            {todayEntries.length === 0 ? (
              <p className={styles.empty}>{t("todayEmpty")}</p>
            ) : (
              <IncomeList
                entries={todayEntries}
                locale={locale}
                today={today}
              />
            )}
          </Section>
        </div>
      </div>
    </main>
  );
}
