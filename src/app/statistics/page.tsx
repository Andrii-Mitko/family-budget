import type { Metadata } from "next";
import Link from "next/link";
import IncomeFilters from "@/components/statistics/IncomeFilters/IncomeFilters";
import StatisticsFilters from "@/components/statistics/StatisticsFilters/StatisticsFilters";
import StatTable from "@/components/statistics/StatTable/StatTable";
import Header from "@/components/layout/Header/Header";
import Section from "@/components/ui/Section/Section";
import { getStatistics } from "@/lib/data/statistics";
import { getTodayIso } from "@/lib/format";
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

  const year = getTodayIso().slice(0, 4);

  // Кожна зона зберігає параметри сусідньої, тому швидкі посилання їх додають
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

        <section className={styles.zone} aria-labelledby="expenses-title">
          <h2 id="expenses-title" className={styles.zoneTitle}>
            Витрати
          </h2>

          <nav
            className={styles.quick}
            aria-label="Швидкий вибір періоду витрат"
          >
            <Link href={toHref(keepIncome)} className={styles.pill}>
              Поточний період
            </Link>

            <Link
              href={toHref([
                ["from", `${year}-01-01`],
                ["to", `${year}-12-31`],
                ...keepIncome,
              ])}
              className={styles.pill}
            >
              Рік {year}
            </Link>
          </nav>

          <div className={styles.stack}>
            <Section title="Фільтр по витратах">
              <StatisticsFilters
                query={expenses.query}
                groups={expenses.groupOptions}
                fixedOptions={expenses.fixedOptions}
                hiddenParams={keepIncome}
                resetHref={toHref(keepIncome)}
              />
            </Section>

            <div className={styles.results}>
              {expenses.count === 0 ? (
                <p className={styles.empty}>За цим вибором витрат немає</p>
              ) : (
                <>
                  <Section title="Витрати по місяцях">
                    <StatTable
                      rows={expenses.months}
                      total={expenses.total}
                      labelHeader="Місяць"
                    />
                  </Section>

                  <Section title="Витрати по розділах">
                    <StatTable
                      rows={expenses.groups}
                      total={expenses.total}
                      labelHeader="Розділ"
                    />
                  </Section>

                  <Section title="Витрати по категоріях">
                    <StatTable
                      rows={expenses.categories}
                      total={expenses.total}
                      labelHeader="Категорія"
                    />
                  </Section>
                </>
              )}
            </div>
          </div>
        </section>

        <section className={styles.zone} aria-labelledby="income-title">
          <h2 id="income-title" className={styles.zoneTitle}>
            Доходи
          </h2>

          <nav
            className={styles.quick}
            aria-label="Швидкий вибір періоду доходів"
          >
            <Link href={toHref(keepExpenses)} className={styles.pill}>
              Поточний період
            </Link>

            <Link
              href={toHref([
                ["ifrom", `${year}-01-01`],
                ["ito", `${year}-12-31`],
                ...keepExpenses,
              ])}
              className={styles.pill}
            >
              Рік {year}
            </Link>
          </nav>

          <div className={styles.stack}>
            <Section title="Фільтр по доходах">
              <IncomeFilters
                query={income.query}
                options={income.options}
                hiddenParams={keepExpenses}
                resetHref={toHref(keepExpenses)}
              />
            </Section>

            <div className={styles.results}>
              {income.count === 0 ? (
                <p className={styles.empty}>За цим вибором доходів немає</p>
              ) : (
                <>
                  <Section title="Доходи по місяцях">
                    <StatTable
                      rows={income.months}
                      total={income.total}
                      labelHeader="Місяць"
                    />
                  </Section>

                  <Section title="Доходи по статтях">
                    <StatTable
                      rows={income.items}
                      total={income.total}
                      labelHeader="Стаття"
                    />
                  </Section>
                </>
              )}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
