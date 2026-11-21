import Header from "@/components/layout/Header/Header";
import BalanceCard from "@/components/ui/BalanceCard/BalanceCard";
import NavigationCard from "@/components/ui/NavigationCard/NavigationCard";
import { navigation } from "@/lib/navigation";
import styles from "./page.module.css";

// Дата має оновлюватись щоразу, а не фіксуватись при білді
export const dynamic = "force-dynamic";

export default function Home() {
  return (
    <main className={styles.main}>
      <div className="container">
        <Header />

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
