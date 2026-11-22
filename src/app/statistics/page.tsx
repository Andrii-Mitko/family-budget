import type { Metadata } from "next";
import Link from "next/link";
import StatisticsFilters from "@/components/statistics/StatisticsFilters/StatisticsFilters";
import StatTable from "@/components/statistics/StatTable/StatTable";
import Header from "@/components/layout/Header/Header";
import BalanceCard from "@/components/ui/BalanceCard/BalanceCard";
import Section from "@/components/ui/Section/Section";
import { getStatistics } from "@/lib/data/statistics";
import { formatDate, getTodayIso } from "@/lib/format";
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
  const { query } = data;

  const year = getTodayIso().slice(0, 4);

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
            <BalanceCard
              label="Витрати за вибором"
              amount={data.total}
              description={`${formatDate(query.from)} – ${formatDate(query.to)} · записів: ${data.count}`}
            />

            {data.count === 0 ? (
              <p className={styles.empty}>За цим вибором витрат немає</p>
            ) : (
              <>
                <Section title="По місяцях">
                  <StatTable
                    rows={data.months}
                    total={data.total}
                    labelHeader="Місяць"
                  />
                </Section>

                <Section title="По розділах">
                  <StatTable
                    rows={data.groups}
                    total={data.total}
                    labelHeader="Розділ"
                  />
                </Section>

                <Section title="По категоріях">
                  <StatTable
                    rows={data.categories}
                    total={data.total}
                    labelHeader="Категорія"
                  />
                </Section>
              </>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
