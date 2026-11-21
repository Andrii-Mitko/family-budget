import Header from "@/components/layout/Header/Header";
import BalanceCard from "@/components/ui/BalanceCard/BalanceCard";
import NavigationCard from "@/components/ui/NavigationCard/NavigationCard";
import { navigation, settingsLink } from "@/lib/navigation";
import { canManageSettings } from "@/lib/permissions";
import { requireUser } from "@/lib/session";
import styles from "./page.module.css";
import { getBudgetOverview } from "@/lib/data/budget";
import { formatCurrency } from "@/lib/format";

export default async function Home() {
  const user = await requireUser();

  const overview = await getBudgetOverview(user.familyId);

  const items = canManageSettings(user.role)
    ? [...navigation, settingsLink]
    : navigation;

  return (
    <main className={styles.main}>
      <div className="container">
        <Header displayName={user.displayName} />

        <BalanceCard
          label="Доступно сьогодні"
          amount={overview?.availableToday ?? 0}
          description={
            overview
              ? `Ліміт на день: ${formatCurrency(overview.dailyLimit)}, з урахуванням перенесеного залишку`
              : "Період ще не налаштовано"
          }
        />

        <section className={styles.navigation}>
          <h1 className={styles.sectionTitle}>Мій бюджет</h1>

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
