import { getTranslations } from "next-intl/server";
import Header from "@/components/layout/Header/Header";
import BalanceCard from "@/components/ui/BalanceCard/BalanceCard";
import NavigationCard from "@/components/ui/NavigationCard/NavigationCard";
import { getIntlLocale } from "@/i18n/server";
import { getBudgetOverview } from "@/lib/data/budget";
import { getPendingCount } from "@/lib/data/members";
import { formatCurrency, formatDate } from "@/lib/format";
import { navigation } from "@/lib/navigation";
import { closePastPeriods } from "@/lib/period-history";
import { requireUser } from "@/lib/session";
import styles from "./page.module.css";

export default async function Home() {
  // Незалежні запити виконуються паралельно
  const [t, locale, user] = await Promise.all([
    getTranslations("home"),
    getIntlLocale(),
    requireUser(),
  ]);

  await closePastPeriods(user.familyId);

  const [overview, pendingCount] = await Promise.all([
    getBudgetOverview(user.familyId),
    getPendingCount(user),
  ]);

  return (
    <main className={styles.main}>
      <div className="container">
        <Header displayName={user.displayName} pendingCount={pendingCount} />

        <BalanceCard
          label={t("dailyLimit")}
          amount={overview.dailyLimit}
          locale={locale}
          description={t("remaining", {
            remaining: formatCurrency(overview.remaining, locale),
            date: formatDate(overview.endDate, locale),
          })}
        />

        <section className={styles.navigation}>
          <nav aria-label={t("navigation")}>
            <ul className={styles.navigationList}>
              {navigation.map(({ key, ...item }) => (
                <li key={item.href}>
                  <NavigationCard
                    {...item}
                    title={t(`nav.${key}.title`)}
                    description={t(`nav.${key}.description`)}
                  />
                </li>
              ))}
            </ul>
          </nav>
        </section>
      </div>
    </main>
  );
}
