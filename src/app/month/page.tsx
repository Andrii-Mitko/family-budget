import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getTranslations } from "next-intl/server";
import DayGroup from "@/components/expenses/DayGroup/DayGroup";
import Header from "@/components/layout/Header/Header";
import { getMonthExpensesData } from "@/lib/data/month-expenses";
import { formatCurrency, getTodayIso } from "@/lib/format";
import { requireUser } from "@/lib/session";
import { getIntlLocale } from "@/i18n/server";
import styles from "./page.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("month");

  return { title: `${t("metaTitle")} — Family Budget` };
}

export default async function MonthPage() {
  const [t, te, tc, user, locale] = await Promise.all([
    getTranslations("month"),
    getTranslations("expenses"),
    getTranslations("common"),
    requireUser(),
    getIntlLocale(),
  ]);

  const data = await getMonthExpensesData(user, {
    locale,
    uncategorizedLabel: t("uncategorized"),
  });

  const today = getTodayIso();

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
      <div className="container">
        <Header displayName={user.displayName} />

        <div className={styles.pageHeading}>
          <Link href="/" className={styles.back}>
            <ArrowLeft size={17} aria-hidden="true" />
            {tc("back")}
          </Link>

          <h1 className={styles.title}>{t("metaTitle")}</h1>
        </div>

        <section className={styles.summary}>
          <div className={styles.summaryContent}>
            <p className={styles.month}>{data.monthLabel}</p>

            <p className={styles.sum}>
              {formatCurrency(data.monthTotal, locale)}
            </p>

            <p className={styles.count}>{t("count", { count: data.count })}</p>
          </div>

          <div className={styles.summaryDecoration} aria-hidden="true" />
        </section>

        {data.days.length === 0 ? (
          <p className={styles.empty}>{t("empty")}</p>
        ) : (
          <div className={styles.days}>
            {data.days.map((day) => (
              <DayGroup
                key={day.date}
                day={day}
                groups={data.groups}
                today={today}
                locale={locale}
                labels={labels}
              />
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
