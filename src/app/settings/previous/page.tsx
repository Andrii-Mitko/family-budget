import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import DayGroup from "@/components/expenses/DayGroup/DayGroup";
import IncomeList from "@/components/income/IncomeList/IncomeList";
import PageHeader from "@/components/layout/PageHeader/PageHeader";
import BudgetItemSheet from "@/components/settings/BudgetItemSheet/BudgetItemSheet";
import CarryoverRow from "@/components/settings/CarryoverRow/CarryoverRow";
import Card from "@/components/ui/Card/Card";
import RowList from "@/components/ui/RowList/RowList";
import { intlLocales } from "@/i18n/config";
import { getAppLocale } from "@/i18n/server";
import { getIncomeOverview, isNewIncome } from "@/lib/data/income";
import { getMonthExpensesData } from "@/lib/data/month-expenses";
import { getSettingsData } from "@/lib/data/settings";
import { formatCurrency, getTodayIso } from "@/lib/format";
import { getPreviousPeriod, toMonthKey } from "@/lib/period";
import { canManageAdmins } from "@/lib/permissions";
import { requireUser } from "@/lib/session";
import styles from "./page.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("settings");

  return { title: `${t("pages.previous")} — Family Budget` };
}

// Усе за минулий місяць: постійні статті, разові доходи й витрати.
// Змінює лише глава, залишок у поточному місяці перераховується сам
export default async function PreviousMonthPage() {
  const [t, te, tm, tc, user, appLocale] = await Promise.all([
    getTranslations("settings"),
    getTranslations("expenses"),
    getTranslations("month"),
    getTranslations("common"),
    requireUser(),
    getAppLocale(),
  ]);
  const locale = intlLocales[appLocale];

  if (!canManageAdmins(user.role)) {
    redirect("/menu");
  }

  const today = getTodayIso();
  const period = getPreviousPeriod(today);
  const month = toMonthKey(period.startDate);

  const [{ previous }, income, expenses] = await Promise.all([
    getSettingsData(user),
    getIncomeOverview(user, { month, locale: appLocale }),
    getMonthExpensesData(user, {
      locale,
      uncategorizedLabel: tm("uncategorized"),
      month,
    }),
  ]);

  const monthName = new Intl.DateTimeFormat(locale, {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${period.startDate}T12:00:00Z`));

  const oneOffIncome = income.entries.filter(isNewIncome);
  // Залишок із позаминулого місяця, лише для перегляду
  const carryovers = income.entries.filter((entry) => !isNewIncome(entry));

  const fixedSections = previous
    ? [
        {
          type: "income" as const,
          title: t("previousFixedIncome"),
          items: previous.income,
          carryovers,
        },
        {
          type: "fixed" as const,
          title: t("fixed"),
          items: previous.fixed,
          carryovers: [],
        },
      ]
    : [];

  const dayLabels = {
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
    <>
      <PageHeader
        title={t("pages.previous")}
        back={{ href: "/menu", label: tc("backMenu") }}
      />

      <p className={styles.hint}>{t("previousHint", { month: monthName })}</p>

      {fixedSections.length > 0 && (
        <div className={styles.columns}>
          {fixedSections.map((section) => (
            <Card key={section.type} title={section.title}>
              {section.items.length + section.carryovers.length === 0 ? (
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

                  {section.carryovers.map((entry) => (
                    <CarryoverRow
                      key={entry.id}
                      entry={entry}
                      locale={locale}
                    />
                  ))}
                </RowList>
              )}
            </Card>
          ))}
        </div>
      )}

      <Card
        title={t("previousOneOff")}
        description={t("previousTotal", {
          total: formatCurrency(income.total, locale),
        })}
      >
        {oneOffIncome.length === 0 ? (
          <p className={styles.none}>{tc("none")}</p>
        ) : (
          <IncomeList entries={oneOffIncome} locale={locale} today={today} />
        )}
      </Card>

      <section className={styles.expenses}>
        <header className={styles.expensesHeader}>
          <h2 className={styles.expensesTitle}>{t("previousExpenses")}</h2>
          <span className={styles.expensesTotal}>
            {t("previousTotal", {
              total: formatCurrency(expenses.monthTotal, locale),
            })}
          </span>
        </header>

        {expenses.days.length === 0 ? (
          <p className={styles.none}>{tc("none")}</p>
        ) : (
          <div className={styles.days}>
            {expenses.days.map((day) => (
              <DayGroup
                key={day.date}
                day={day}
                groups={expenses.groups}
                categoryUses={expenses.categoryUses}
                today={today}
                locale={locale}
                labels={dayLabels}
              />
            ))}
          </div>
        )}
      </section>

      <p className={styles.hint}>{t("previousAddHint")}</p>
    </>
  );
}
