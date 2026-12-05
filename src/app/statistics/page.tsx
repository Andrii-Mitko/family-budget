import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import Header from "@/components/layout/Header/Header";
import BreakdownChart from "@/components/statistics/BreakdownChart/BreakdownChart";
import IncomeFilters from "@/components/statistics/IncomeFilters/IncomeFilters";
import MonthBars from "@/components/statistics/MonthBars/MonthBars";
import StatisticsFilters from "@/components/statistics/StatisticsFilters/StatisticsFilters";
import StatisticsZone from "@/components/statistics/StatisticsZone/StatisticsZone";
import StatTable from "@/components/statistics/StatTable/StatTable";
import Disclosure from "@/components/ui/Disclosure/Disclosure";
import { getStatistics } from "@/lib/data/statistics";
import { formatDate } from "@/lib/format";
import { requireUser } from "@/lib/session";
import {
  countExpenseFilters,
  countIncomeFilters,
  expenseParams,
  formatShortRange,
  incomeParams,
  toHref,
} from "@/lib/statistics-params";
import type { RawParams } from "@/lib/validations/statistics";
import { averagePerMonth } from "@/lib/budget";
import styles from "./page.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("statistics");

  return { title: `${t("title")} — Family Budget` };
}

type StatisticsPageProps = {
  searchParams: Promise<RawParams>;
};

export default async function StatisticsPage({
  searchParams,
}: StatisticsPageProps) {
  const [t, tc, user, params] = await Promise.all([
    getTranslations("statistics"),
    getTranslations("common"),
    requireUser(),
    searchParams,
  ]);
  const { expenses, income } = await getStatistics(user.familyId, params);

  // Кожна форма зберігає параметри сусідньої, щоб відправка не скидала її
  const keepIncome = incomeParams(income.query);
  const keepExpenses = expenseParams(expenses.query);

  return (
    <main className={styles.main}>
      <div className="container">
        <Header displayName={user.displayName} />

        <Link href="/" className={styles.back}>
          {tc("back")}
        </Link>

        <h1 className={styles.title}>{t("title")}</h1>

        <div className={styles.zones}>
          <StatisticsZone
            id="expenses"
            title={t("expenses")}
            icon="💸"
            tone="expense"
            total={expenses.total}
            averagePerMonth={averagePerMonth(
              expenses.total,
              expenses.query.from,
              expenses.query.to,
            )}
            period={`${formatDate(expenses.query.from)} – ${formatDate(expenses.query.to)}`}
            count={expenses.count}
            filterTitle={t("expensesFilter")}
            filterRange={formatShortRange(
              expenses.query.from,
              expenses.query.to,
            )}
            activeFilters={countExpenseFilters(expenses.query)}
            emptyText={t("expensesEmpty")}
            filter={
              <StatisticsFilters
                query={expenses.query}
                groups={expenses.groupOptions}
                fixedOptions={expenses.fixedOptions}
                hiddenParams={keepIncome}
                resetHref={toHref(keepIncome)}
              />
            }
          >
            {expenses.months.length > 1 && (
              <MonthBars title={t("byMonth")} rows={expenses.months} />
            )}

            <BreakdownChart title={t("byGroups")} rows={expenses.groups} />

            <Disclosure summary={t("categories")}>
              <StatTable
                rows={expenses.categories}
                total={expenses.total}
                labelHeader={t("category")}
                from={expenses.query.from}
                to={expenses.query.to}
              />
            </Disclosure>
          </StatisticsZone>

          <StatisticsZone
            id="income"
            title={t("income")}
            icon="💰"
            tone="income"
            total={income.total}
            averagePerMonth={averagePerMonth(
              income.total,
              income.query.from,
              income.query.to,
            )}
            period={`${formatDate(income.query.from)} – ${formatDate(income.query.to)}`}
            count={income.count}
            filterTitle={t("incomeFilter")}
            filterRange={formatShortRange(income.query.from, income.query.to)}
            activeFilters={countIncomeFilters(income.query)}
            emptyText={t("incomeEmpty")}
            filter={
              <IncomeFilters
                query={income.query}
                options={income.options}
                monthOptions={income.monthOptions}
                hiddenParams={keepExpenses}
                resetHref={toHref(keepExpenses)}
              />
            }
          >
            {income.months.length > 1 && (
              <MonthBars title={t("byMonth")} rows={income.months} />
            )}

            <BreakdownChart title={t("byItems")} rows={income.items} />
          </StatisticsZone>
        </div>
      </div>
    </main>
  );
}
