import type { Metadata } from "next";
import Link from "next/link";
import { deleteExpenseAction } from "@/actions/expenses";
import CategoryPicker from "@/components/forms/CategoryPicker/CategoryPicker";
import Header from "@/components/layout/Header/Header";
import Button from "@/components/ui/Button/Button";
import ItemRow from "@/components/ui/ItemRow/ItemRow";
import Section from "@/components/ui/Section/Section";
import { getExpensesPageData } from "@/lib/data/expenses";
import { formatCurrency, getTodayIso } from "@/lib/format";
import { canManageSettings } from "@/lib/permissions";
import { requireUser } from "@/lib/session";
import styles from "./page.module.css";

export const metadata: Metadata = { title: "Додати витрати — Family Budget" };

export default async function ExpensesPage() {
  const user = await requireUser();
  const data = await getExpensesPageData(user);
  const isAdmin = canManageSettings(user.role);

  return (
    <main className={styles.main}>
      <div className="container">
        <Header displayName={user.displayName} />

        <Link href="/" className={styles.back}>
          ← На головну
        </Link>

        <h1 className={styles.title}>Додати витрати</h1>

        <div className={styles.stack}>
          <Section title="Оберіть категорію">
            {data.groups.length > 0 ? (
              <CategoryPicker groups={data.groups} today={getTodayIso()} />
            ) : (
              <p className={styles.empty}>
                Категорій ще немає.{" "}
                {isAdmin ? (
                  <Link href="/settings" className={styles.link}>
                    Додайте їх у налаштуваннях
                  </Link>
                ) : (
                  "Керуючий має додати їх у налаштуваннях."
                )}
              </p>
            )}
          </Section>

          <Section
            title="Сьогодні"
            description={`Разом: ${formatCurrency(data.dayTotal)}`}
          >
            {data.expenses.length === 0 ? (
              <p className={styles.empty}>Витрат ще немає</p>
            ) : (
              <ul>
                {data.expenses.map((expense) => (
                  <ItemRow
                    key={expense.id}
                    title={expense.categoryName}
                    meta={`${formatCurrency(expense.amount)} · ${expense.authorName}, ${expense.time}`}
                  >
                    {expense.canDelete && (
                      <form action={deleteExpenseAction}>
                        <input type="hidden" name="id" value={expense.id} />
                        <Button type="submit" variant="danger" size="sm">
                          Видалити
                        </Button>
                      </form>
                    )}
                  </ItemRow>
                ))}
              </ul>
            )}
          </Section>
        </div>
      </div>
    </main>
  );
}
