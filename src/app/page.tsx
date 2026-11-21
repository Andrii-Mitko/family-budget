import Header from "@/components/layout/Header/Header";
import BalanceCard from "@/components/ui/BalanceCard/BalanceCard";
import NavigationCard from "@/components/ui/NavigationCard/NavigationCard";
import { getBudgetOverview } from "@/lib/data/budget";
import { formatCurrency, formatDate } from "@/lib/format";
import { navigation } from "@/lib/navigation";
import { requireUser } from "@/lib/session";
import styles from "./page.module.css";

export default async function Home() {
  const user = await requireUser();
  const overview = await getBudgetOverview(user.familyId);

  return (
    <main className={styles.main}>
      <div className="container">
        <Header displayName={user.displayName} />

        <BalanceCard
          label="Доступно сьогодні"
          amount={overview.availableToday}
          description={`Ліміт на день: ${formatCurrency(overview.dailyLimit)} · період ${formatDate(overview.startDate)} – ${formatDate(overview.endDate)}`}
        />

        <section className={styles.navigation}>
          <nav aria-label="Основна навігація">
            <ul className={styles.navigationList}>
              {navigation.map((item) => (
                <li key={item.href}>
                  <NavigationCard {...item} />
                </li>
              ))}
            </ul>
          </nav>
        </section>
      </div>
    </main>
  );
}
