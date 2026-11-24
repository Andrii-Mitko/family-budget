import type { Metadata } from "next";
import Link from "next/link";
import DayGroup from "@/components/expenses/DayGroup/DayGroup";
import Header from "@/components/layout/Header/Header";
import { getMonthExpensesData } from "@/lib/data/month-expenses";
import { formatCurrency } from "@/lib/format";
import { requireUser } from "@/lib/session";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Витрати за місяць — Family Budget",
};

export default async function MonthPage() {
  const user = await requireUser();
  const data = await getMonthExpensesData(user);

  return (
    <main className={styles.main}>
      <div className="container">
        <Header displayName={user.displayName} />

        <Link href="/" className={styles.back}>
          ← На головну
        </Link>

        <section className={styles.summary}>
          <p className={styles.month}>{data.monthLabel}</p>
          <p className={styles.sum}>{formatCurrency(data.monthTotal)}</p>
          <p className={styles.count}>Записів: {data.count}</p>
        </section>

        {data.days.length === 0 ? (
          <p className={styles.empty}>Цього місяця витрат ще немає</p>
        ) : (
          <div className={styles.days}>
            {data.days.map((day) => (
              <DayGroup key={day.date} day={day} />
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
