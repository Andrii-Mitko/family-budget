import Header from "@/components/layout/Header/Header";
import BalanceCard from "@/components/ui/BalanceCard/BalanceCard";
import NavigationCard from "@/components/ui/NavigationCard/NavigationCard";
import { getBudgetOverview } from "@/lib/data/budget";
import { formatCurrency, formatDate } from "@/lib/format";
import { navigation } from "@/lib/navigation";
import { requireUser } from "@/lib/session";
import styles from "./page.module.css";
import { getPendingCount } from "@/lib/data/members";

export default async function Home() {
  const user = await requireUser();

  const [overview, pendingCount] = await Promise.all([
    getBudgetOverview(user.familyId),
    getPendingCount(user),
  ]);

  const items = navigation.map((item) =>
    item.href === "/settings" && pendingCount > 0
      ? { ...item, badge: pendingCount }
      : item,
  );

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
              {items.map((item) => (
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
