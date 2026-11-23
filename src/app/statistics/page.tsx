import type { Metadata } from "next";
import Link from "next/link";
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
import { expenseParams, incomeParams, toHref } from "@/lib/statistics-params";
import type { RawParams } from "@/lib/validations/statistics";
import styles from "./page.module.css";

export const metadata: Metadata = { title: "Статистика — Family Budget" };

type StatisticsPageProps = {
  searchParams: Promise<RawParams>;
};

export default async function StatisticsPage({
  searchParams,
}: StatisticsPageProps) {
  const user = await requireUser();
  const { expenses, income } = await getStatistics(
    user.familyId,
    await searchParams,
  );

  // Кожна форма зберігає параметри сусідньої, щоб відправка не скидала її
  const keepIncome = incomeParams(income.query);
  const keepExpenses = expenseParams(expenses.query);

  return (
    <main className={styles.main}>
      <div className="container">
        <Header displayName={user.displayName} />

        <Link href="/" className={styles.back}>
          ← На головну
        </Link>

        <h1 className={styles.title}>Статистика</h1>

        <div className={styles.zones}>
          <StatisticsZone
            title="Витрати"
            icon="💸"
            tone="expense"
            total={expenses.total}
            period={`${formatDate(expenses.query.from)} – ${formatDate(expenses.query.to)}`}
            count={expenses.count}
            filterTitle="Фільтр по витратах"
            emptyText="За цим вибором витрат немає"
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
              <MonthBars title="По місяцях" rows={expenses.months} />
            )}

            <BreakdownChart title="По розділах" rows={expenses.groups} />

            <Disclosure summary="Категорії">
              <StatTable
                rows={expenses.categories}
                total={expenses.total}
                labelHeader="Категорія"
              />
            </Disclosure>
          </StatisticsZone>

          <StatisticsZone
            title="Доходи"
            icon="💰"
            tone="income"
            total={income.total}
            period={`${formatDate(income.query.from)} – ${formatDate(income.query.to)}`}
            count={income.count}
            filterTitle="Фільтр по доходах"
            emptyText="За цим вибором доходів немає"
            filter={
              <IncomeFilters
                query={income.query}
                options={income.options}
                hiddenParams={keepExpenses}
                resetHref={toHref(keepExpenses)}
              />
            }
          >
            {income.months.length > 1 && (
              <MonthBars title="По місяцях" rows={income.months} />
            )}

            <BreakdownChart title="По статтях" rows={income.items} />
          </StatisticsZone>
        </div>
      </div>
    </main>
  );
}
