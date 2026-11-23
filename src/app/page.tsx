import Header from "@/components/layout/Header/Header";
import BalanceCard from "@/components/ui/BalanceCard/BalanceCard";
import NavigationCard from "@/components/ui/NavigationCard/NavigationCard";
import { getBudgetOverview } from "@/lib/data/budget";
import { getPendingCount } from "@/lib/data/members";
import { formatCurrency, formatDate } from "@/lib/format";
import { navigation } from "@/lib/navigation";
import { requireUser } from "@/lib/session";
import styles from "./page.module.css";
import { closePastPeriods } from "@/lib/period-history";

export default async function Home() {
  const user = await requireUser();

  await closePastPeriods(user.familyId);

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
          label="Ліміт на сьогодні"
          amount={overview.dailyLimit}
          description={`Залишилось ${formatCurrency(overview.remaining)} до ${formatDate(overview.endDate)}`}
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
