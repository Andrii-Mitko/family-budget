import Header from "@/components/layout/Header/Header";
import BalanceCard from "@/components/ui/BalanceCard/BalanceCard";
import NavigationCard from "@/components/ui/NavigationCard/NavigationCard";
import { navigation } from "@/lib/navigation";
import { requireUser } from "@/lib/session";
import styles from "./page.module.css";

export default async function Home() {
  const user = await requireUser();

  return (
    <main className={styles.main}>
      <div className="container">
        <Header displayName={user.displayName} />

        <BalanceCard
          label="Доступно сьогодні"
          amount={0}
          description="Денний ліміт з урахуванням перенесеного залишку"
        />

        <section className={styles.navigation}>
          <h1 className={styles.sectionTitle}>Мій бюджет</h1>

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
