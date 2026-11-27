import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import DayGroup from "@/components/expenses/DayGroup/DayGroup";
import Header from "@/components/layout/Header/Header";
import { getMonthExpensesData } from "@/lib/data/month-expenses";
import { formatCurrency } from "@/lib/format";
import { requireUser } from "@/lib/session";
import styles from "./page.module.css";
import { getIntlLocale } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("month");

  return { title: `${t("metaTitle")} — Family Budget` };
}

export default async function MonthPage() {
  const [t, tc, user, locale] = await Promise.all([
    getTranslations("month"),
    getTranslations("common"),
    requireUser(),
    getIntlLocale(),
  ]);
  const data = await getMonthExpensesData(user, {
    locale,
    uncategorizedLabel: t("uncategorized"),
  });

  return (
    <main className={styles.main}>
      <div className="container">
        <Header displayName={user.displayName} />

        <Link href="/" className={styles.back}>
          {tc("back")}
        </Link>

        <section className={styles.summary}>
          <p className={styles.month}>{data.monthLabel}</p>
          <p className={styles.sum}>{formatCurrency(data.monthTotal)}</p>
          <p className={styles.count}>{t("count", { count: data.count })}</p>
        </section>

        {data.days.length === 0 ? (
          <p className={styles.empty}>{t("empty")}</p>
        ) : (
          <div className={styles.days}>
            {data.days.map((day) => (
              <DayGroup key={day.date} day={day} locale={locale} />
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
