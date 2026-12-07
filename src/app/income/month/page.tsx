import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import Header from "@/components/layout/Header/Header";
import IncomeList from "@/components/income/IncomeList/IncomeList";
import Section from "@/components/ui/Section/Section";
import { getIntlLocale } from "@/i18n/server";
import {
  getIncomeOverview,
  isNewIncome,
  type IncomeEntryRow,
} from "@/lib/data/income";
import { formatCurrency, formatDate, getTodayIso } from "@/lib/format";
import { requireUser } from "@/lib/session";

import styles from "../page.module.css";

type Day = { date: string; total: number; entries: IncomeEntryRow[] };

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("income");

  return { title: `${t("monthMetaTitle")} — Family Budget` };
}

export default async function IncomeMonthPage() {
  const [t, tc, locale, user] = await Promise.all([
    getTranslations("income"),
    getTranslations("common"),
    getIntlLocale(),
    requireUser(),
  ]);
  const overview = await getIncomeOverview(user);

  const today = getTodayIso();

  // Записи вже відсортовані за датою, тому однакові дні йдуть підряд
  const days = overview.entries.reduce<Day[]>((result, entry) => {
    const last = result.at(-1);
    // Перенос видно у списку дня, але в підсумок він не входить
    const amount = isNewIncome(entry) ? entry.amount : 0;

    if (last?.date === entry.date) {
      last.entries.push(entry);
      last.total += amount;
    } else {
      result.push({ date: entry.date, total: amount, entries: [entry] });
    }

    return result;
  }, []);

  return (
    <main className={styles.main}>
      <div className="container">
        <Header displayName={user.displayName} />

        <Link href="/" className={styles.back}>
          {tc("back")}
        </Link>

        <h1 className={styles.title}>{t("monthTitle")}</h1>

        {days.length === 0 ? (
          <p className={styles.empty}>{t("monthEmpty")}</p>
        ) : (
          <>
            <p className={styles.summary}>
              {t("monthSummary", {
                count: overview.count,
                total: formatCurrency(overview.total, locale),
              })}
            </p>

            <div className={styles.grid}>
              {days.map((day) => (
                <Section
                  key={day.date}
                  title={formatDate(day.date, locale)}
                  description={t("dayTotal", {
                    total: formatCurrency(day.total, locale),
                  })}
                >
                  <IncomeList
                    entries={day.entries}
                    locale={locale}
                    today={today}
                  />
                </Section>
              ))}
            </div>
          </>
        )}
      </div>
    </main>
  );
}
