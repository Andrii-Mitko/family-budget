import { cookies } from "next/headers";
import { getTranslations } from "next-intl/server";
import Header from "@/components/layout/Header/Header";
import BalanceCard from "@/components/ui/BalanceCard/BalanceCard";
import NavigationCard from "@/components/ui/NavigationCard/NavigationCard";
import { getIntlLocale } from "@/i18n/server";
import { getBudgetOverview } from "@/lib/data/budget";
import { getPendingCount } from "@/lib/data/members";
import { formatCurrency, formatDate } from "@/lib/format";
import { HOME_VIEW_COOKIE, parseHomeView } from "@/lib/home-view";
import { navigationColumns } from "@/lib/navigation";
import { closePastPeriods } from "@/lib/period-history";
import { requireUser } from "@/lib/session";
import ViewSwitch from "./_components/ViewSwitch/ViewSwitch";
import styles from "./page.module.css";

export default async function Home() {
  // Незалежні запити виконуються паралельно
  const [t, locale, user, cookieStore] = await Promise.all([
    getTranslations("home"),
    getIntlLocale(),
    requireUser(),
    cookies(),
  ]);

  await closePastPeriods(user.familyId);

  const [overview, pendingCount] = await Promise.all([
    getBudgetOverview(user.familyId),
    getPendingCount(user),
  ]);

  const isLimitView =
    parseHomeView(cookieStore.get(HOME_VIEW_COOKIE)?.value) === "limit";

  const limit = formatCurrency(overview.dailyLimit, locale);
  const remaining = formatCurrency(overview.remaining, locale);
  const date = formatDate(overview.endDate, locale);

  return (
    <main className={styles.main}>
      <div className="container">
        <Header displayName={user.displayName} pendingCount={pendingCount} />

        <BalanceCard
          label={isLimitView ? t("dailyLimit") : t("remainingLabel", { date })}
          amount={isLimitView ? overview.dailyLimit : overview.remaining}
          locale={locale}
          description={
            isLimitView
              ? t("remaining", { remaining, date })
              : t("limitDescription", { amount: limit })
          }
          action={<ViewSwitch next={isLimitView ? "remaining" : "limit"} />}
        />

        <section className={styles.navigation}>
          <nav aria-label={t("navigation")}>
            <div className={styles.columns}>
              {navigationColumns.map((column) => (
                <ul
                  key={column.id}
                  className={styles.column}
                  aria-label={t(`columns.${column.id}`)}
                >
                  {column.items.map(({ key, ...item }) => (
                    <li key={item.href}>
                      <NavigationCard
                        {...item}
                        title={t(`nav.${key}.title`)}
                        description={t(`nav.${key}.description`)}
                      />
                    </li>
                  ))}
                </ul>
              ))}
            </div>
          </nav>
        </section>
      </div>
    </main>
  );
}
