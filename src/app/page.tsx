import { cookies } from "next/headers";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Banknote, ChartColumn, ShoppingCart } from "lucide-react";
import NewYearCard from "@/components/new-year/NewYearCard/NewYearCard";
import Snowfall from "@/components/new-year/Snowfall/Snowfall";
import ActionList from "@/components/ui/ActionList/ActionList";
import ActionRow from "@/components/ui/ActionRow/ActionRow";
import Avatar from "@/components/ui/Avatar/Avatar";
import BalanceCard from "@/components/ui/BalanceCard/BalanceCard";
import { getIntlLocale } from "@/i18n/server";
import { getBudgetOverview } from "@/lib/data/budget";
import { getPendingCount } from "@/lib/data/members";
import { formatCurrency, formatDate } from "@/lib/format";
import { HOME_VIEW_COOKIE, parseHomeView } from "@/lib/home-view";
import { getCurrentSecond, isNewYearSeason } from "@/lib/new-year";
import { getNormColor } from "@/lib/norm-color";
import { closePastPeriods } from "@/lib/period-history";
import { requireUser } from "@/lib/session";
import ViewSwitch from "./_components/ViewSwitch/ViewSwitch";
import styles from "./page.module.css";

// Головна як у застосунку: привітання, ліміт, заявки, три швидкі дії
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

  const second = getCurrentSecond();
  const hasSnow = isNewYearSeason(second);

  const date = formatDate(overview.endDate, locale);
  const money = (amount: number): string => formatCurrency(amount, locale);

  // Гроші на місяць закінчились: ділити на дні вже нічого
  const isOverspent = Math.round(overview.remaining) < 0;
  const spentToday = t("spentToday", { spent: money(overview.spentToday) });

  return (
    <main className={styles.main}>
      {hasSnow && <Snowfall />}

      <div className={`container ${styles.content}`}>
        <div className={styles.greeting}>
          <Avatar name={user.displayName} src={user.avatar} size={44} />
          <h1 className={styles.greetingText}>
            {t("greeting", { name: user.displayName })}
          </h1>
        </div>

        {hasSnow && <NewYearCard initialSecond={second} />}

        {/* Від 1024px — дві колонки: баланс ліворуч, дії праворуч */}
        <div className={styles.columns}>
          <div className={styles.column}>
            {isLimitView ? (
              <BalanceCard
                label={t(isOverspent ? "overspent" : "leftToday")}
                amount={isOverspent ? overview.remaining : overview.leftToday}
                locale={locale}
                progress={
                  isOverspent
                    ? undefined
                    : {
                        value: overview.dailyNorm
                          ? overview.spentToday / overview.dailyNorm
                          : 0,
                        color: getNormColor(
                          overview.spentToday,
                          overview.dailyNorm,
                        ),
                        start: t("norm", { norm: money(overview.dailyNorm) }),
                        end: t("spent", { spent: money(overview.spentToday) }),
                      }
                }
                description={isOverspent ? spentToday : undefined}
                note={
                  overview.tomorrowNorm === null
                    ? undefined
                    : t("tomorrowNorm", { norm: money(overview.tomorrowNorm) })
                }
                action={<ViewSwitch next="remaining" />}
              />
            ) : (
              <BalanceCard
                label={t("remainingLabel", { date })}
                amount={overview.remaining}
                locale={locale}
                description={
                  isOverspent
                    ? spentToday
                    : t("leftTodayText", { amount: money(overview.leftToday) })
                }
                action={<ViewSwitch next="limit" />}
              />
            )}

            {pendingCount > 0 && (
              <Link href="/settings/members" className={styles.requests}>
                <span className={styles.requestsTitle}>
                  {t("newRequests", { count: pendingCount })}
                </span>
                <span className={styles.requestsText}>{t("tapToView")}</span>
              </Link>
            )}
          </div>

          <div className={styles.column}>
            <ActionList label={t("navigation")}>
              <ActionRow
                href="/expenses"
                title={t("actions.expense.title")}
                description={t("actions.expense.description")}
                icon={ShoppingCart}
                tint="var(--color-accent)"
              />
              <ActionRow
                href="/income"
                title={t("actions.income.title")}
                description={t("actions.income.description")}
                icon={Banknote}
                tint="var(--color-positive)"
              />
              <ActionRow
                href="/statistics"
                title={t("actions.statistics.title")}
                description={t("actions.statistics.description")}
                icon={ChartColumn}
                tint="var(--color-accent-secondary)"
              />
            </ActionList>
          </div>
        </div>
      </div>
    </main>
  );
}
