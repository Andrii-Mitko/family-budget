import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import IncomeForm from "@/components/forms/IncomeForm/IncomeForm";
import IncomeList from "@/components/income/IncomeList/IncomeList";
import PageHeader from "@/components/layout/PageHeader/PageHeader";
import { intlLocales } from "@/i18n/config";
import { getAppLocale } from "@/i18n/server";
import {
  getIncomeOverview,
  isNewIncome,
  type IncomeEntryRow,
} from "@/lib/data/income";
import { formatCurrency, formatDayLabel, getTodayIso } from "@/lib/format";
import { getPreviousPeriod } from "@/lib/period";
import { canManageAdmins } from "@/lib/permissions";
import { requireUser } from "@/lib/session";
import styles from "./page.module.css";

type Day = { date: string; total: number; entries: IncomeEntryRow[] };

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("income");

  return { title: `${t("metaTitle")} — Family Budget` };
}

// Як вкладка "Доходи" в застосунку: форма зверху, увесь поточний місяць по днях
export default async function IncomePage() {
  const [t, appLocale, user] = await Promise.all([
    getTranslations("income"),
    getAppLocale(),
    requireUser(),
  ]);
  const locale = intlLocales[appLocale];
  const overview = await getIncomeOverview(user, { locale: appLocale });

  // Глава бачить перенос серед постійних доходів, решті та сторінка недоступна
  const entries = canManageAdmins(user.role)
    ? overview.entries.filter(isNewIncome)
    : overview.entries;

  const today = getTodayIso();
  const minDate = getPreviousPeriod(today).startDate;

  // Записи вже відсортовані від нових днів до старих, тому однакові дні йдуть підряд
  const days = entries.reduce<Day[]>((result, entry) => {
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
      <div className={`container ${styles.content}`}>
        <PageHeader title={t("title")} />

        {/* Від 1024px — форма ліворуч, місяць праворуч */}
        <div className={styles.columns}>
          <div className={styles.form}>
            <IncomeForm
              suggestions={overview.suggestions}
              today={today}
              minDate={minDate}
            />
          </div>

          <section className={styles.month}>
            <header className={styles.monthHeader}>
              <h2 className={styles.monthTitle}>{t("thisMonth")}</h2>
              <span className={styles.monthSummary}>
                {t("monthSummary", {
                  count: overview.count,
                  total: formatCurrency(overview.total, locale),
                })}
              </span>
            </header>

            {days.length === 0 ? (
              <p className={styles.empty}>{t("monthEmpty")}</p>
            ) : (
              days.map((day) => (
                <section key={day.date} className={styles.day}>
                  <header className={styles.dayHeader}>
                    <h3 className={styles.dayTitle}>
                      {formatDayLabel(day.date, locale)}
                    </h3>
                    <span className={styles.dayTotal}>
                      {formatCurrency(day.total, locale)}
                    </span>
                  </header>

                  <IncomeList
                    entries={day.entries}
                    locale={locale}
                    today={today}
                  />
                </section>
              ))
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
