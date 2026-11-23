import type { Metadata } from "next";
import Link from "next/link";
import StatisticsFilters from "@/components/statistics/StatisticsFilters/StatisticsFilters";
import StatTable from "@/components/statistics/StatTable/StatTable";
import Header from "@/components/layout/Header/Header";
import BalanceCard from "@/components/ui/BalanceCard/BalanceCard";
import Section from "@/components/ui/Section/Section";
import { getStatistics } from "@/lib/data/statistics";
import { formatCurrency, formatDate, getTodayIso } from "@/lib/format";
import { requireUser } from "@/lib/session";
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
  const data = await getStatistics(user.familyId, await searchParams);
  const { query, income, fixed } = data;

  const year = getTodayIso().slice(0, 4);
  const period = `${formatDate(query.from)} – ${formatDate(query.to)}`;

  // Постійні статті не мають категорії, тому з фільтром вони не рахуються
  const hasFilter = query.groupIds.length > 0 || query.categoryIds.length > 0;
  const isEmpty =
    data.count === 0 && income.items.length === 0 && fixed.items.length === 0;

  return (
    <main className={styles.main}>
      <div className="container">
        <Header displayName={user.displayName} />

        <Link href="/" className={styles.back}>
          ← На головну
        </Link>

        <h1 className={styles.title}>Статистика</h1>

        <nav className={styles.quick} aria-label="Швидкий вибір періоду">
          <Link href="/statistics" className={styles.pill}>
            Поточний період
          </Link>

          <Link
            href={`/statistics?from=${year}-01-01&to=${year}-12-31`}
            className={styles.pill}
          >
            Рік {year}
          </Link>
        </nav>

        <div className={styles.stack}>
          <Section title="Фільтри">
            <StatisticsFilters query={query} options={data.filterOptions} />
          </Section>

          <div className={styles.results}>
            {hasFilter ? (
              <p className={styles.note}>
                З фільтром за категоріями доходи й постійні витрати не
                враховуються
              </p>
            ) : (
              <BalanceCard
                label="Баланс за вибором"
                amount={data.balance}
                description={`Доходи ${formatCurrency(income.total)} − витрати ${formatCurrency(data.total)} − постійні ${formatCurrency(fixed.total)} · ${period}`}
              />
            )}

            <BalanceCard
              label="Витрати за вибором"
              amount={data.total}
              description={`${period} · записів: ${data.count}`}
            />

            {isEmpty ? (
              <p className={styles.empty}>За цим вибором даних немає</p>
            ) : (
              <>
                {income.items.length > 0 && (
                  <Section title="Доходи">
                    <StatTable
                      rows={income.items}
                      total={income.total}
                      labelHeader="Стаття"
                    />

                    {income.months.length > 1 && (
                      <StatTable
                        rows={income.months}
                        total={income.total}
                        labelHeader="Місяць"
                      />
                    )}
                  </Section>
                )}

                {fixed.items.length > 0 && (
                  <Section title="Постійні витрати">
                    <StatTable
                      rows={fixed.items}
                      total={fixed.total}
                      labelHeader="Стаття"
                    />

                    {fixed.months.length > 1 && (
                      <StatTable
                        rows={fixed.months}
                        total={fixed.total}
                        labelHeader="Місяць"
                      />
                    )}
                  </Section>
                )}

                {data.count > 0 && (
                  <>
                    <Section title="Витрати по місяцях">
                      <StatTable
                        rows={data.months}
                        total={data.total}
                        labelHeader="Місяць"
                      />
                    </Section>

                    <Section title="Витрати по розділах">
                      <StatTable
                        rows={data.groups}
                        total={data.total}
                        labelHeader="Розділ"
                      />
                    </Section>

                    <Section title="Витрати по категоріях">
                      <StatTable
                        rows={data.categories}
                        total={data.total}
                        labelHeader="Категорія"
                      />
                    </Section>
                  </>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
