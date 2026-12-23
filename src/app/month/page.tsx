import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import DayGroup from "@/components/expenses/DayGroup/DayGroup";
import PageHeader from "@/components/layout/PageHeader/PageHeader";
import MonthSwitcher from "@/components/ui/MonthSwitcher/MonthSwitcher";
import { getIntlLocale } from "@/i18n/server";
import { getMonthExpensesData } from "@/lib/data/month-expenses";
import { getEditWindow } from "@/lib/edit-window";
import { formatCurrency, getTodayIso } from "@/lib/format";
import { canManageAdmins } from "@/lib/permissions";
import { parseMonthParam, toMonthKey } from "@/lib/period";
import { requireUser } from "@/lib/session";
import styles from "./page.module.css";

type MonthPageProps = {
  searchParams: Promise<{ m?: string | string[] }>;
};

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("month");

  return { title: `${t("metaTitle")} — Family Budget` };
}

export default async function MonthPage({ searchParams }: MonthPageProps) {
  const [t, te, tc, user, locale, params] = await Promise.all([
    getTranslations("month"),
    getTranslations("expenses"),
    getTranslations("common"),
    requireUser(),
    getIntlLocale(),
    searchParams,
  ]);

  const today = getTodayIso();
  const month = parseMonthParam(params.m, today);

  const data = await getMonthExpensesData(user, {
    locale,
    uncategorizedLabel: t("uncategorized"),
    month,
  });

  // Підказка, чому в місяці немає олівців
  const editWindow = getEditWindow(`${month}-01`, today);
  const readOnlyNote =
    editWindow === "closed"
      ? t("readOnlyClosed")
      : editWindow === "previous" && !canManageAdmins(user.role)
        ? t("readOnlyOwner")
        : null;

  const labels = {
    edit: te("editExpense"),
    delete: te("deleteExpense"),
    deleteTitle: te("deleteTitle"),
    deleteText: te("deleteText"),
    deleteConfirm: te("deleteConfirm"),
    amount: te("amount"),
    date: te("date"),
    category: te("category"),
    cancel: tc("cancel"),
    save: tc("save"),
  };

  return (
    <main className={styles.main}>
      <div className={`container ${styles.content}`}>
        <PageHeader title={t("metaTitle")} />

        {/* Від 1024px — підсумок ліворуч, дні праворуч */}
        <div className={styles.columns}>
          <div className={styles.aside}>
            <section className={styles.summary}>
              <div className={styles.summaryContent}>
                <MonthSwitcher
                  basePath="/month"
                  month={month}
                  currentMonth={toMonthKey(today)}
                  label={data.monthLabel}
                  labels={{
                    prevMonth: t("prevMonth"),
                    nextMonth: t("nextMonth"),
                    prevYear: t("prevYear"),
                    nextYear: t("nextYear"),
                    currentMonth: t("currentMonth"),
                  }}
                />

                <p className={styles.sum}>
                  {formatCurrency(data.monthTotal, locale)}
                </p>

                <p className={styles.count}>
                  {t("count", { count: data.count })}
                </p>
              </div>

              <div className={styles.summaryDecoration} aria-hidden="true" />
            </section>

            {readOnlyNote && <p className={styles.readOnly}>{readOnlyNote}</p>}
          </div>

          <div>
            {data.days.length === 0 ? (
              <p className={styles.empty}>{t("empty")}</p>
            ) : (
              <div className={styles.days}>
                {data.days.map((day) => (
                  <DayGroup
                    key={day.date}
                    day={day}
                    groups={data.groups}
                    categoryUses={data.categoryUses}
                    today={today}
                    locale={locale}
                    labels={labels}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
