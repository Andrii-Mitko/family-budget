import type { Metadata } from "next";
import Link from "next/link";
import { deleteExpenseAction } from "@/actions/expenses";
import ExpenseForm from "@/components/forms/ExpenseForm/ExpenseForm";
import Header from "@/components/layout/Header/Header";
import Button from "@/components/ui/Button/Button";
import Field from "@/components/ui/Field/Field";
import ItemRow from "@/components/ui/ItemRow/ItemRow";
import Section from "@/components/ui/Section/Section";
import { getExpensesPageData } from "@/lib/data/expenses";
import { formatCurrency, getTodayIso } from "@/lib/format";
import { canManageSettings } from "@/lib/permissions";
import { requireUser } from "@/lib/session";
import styles from "./page.module.css";

export const metadata: Metadata = { title: "Щоденні витрати — Family Budget" };

type ExpensesPageProps = {
  searchParams: Promise<{ date?: string }>;
};

export default async function ExpensesPage({
  searchParams,
}: ExpensesPageProps) {
  const user = await requireUser();
  const { date: dateParam } = await searchParams;

  // Невалідну дату з URL замінюємо на сьогоднішню
  const today = getTodayIso();
  const date =
    dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam) ? dateParam : today;

  const data = await getExpensesPageData(user, date);
  const isAdmin = canManageSettings(user.role);
  const canAdd = data.period !== null && data.categories.length > 0;

  return (
    <main className={styles.main}>
      <div className="container">
        <Header displayName={user.displayName} />

        <Link href="/" className={styles.back}>
          ← На головну
        </Link>

        <h1 className={styles.title}>Щоденні витрати</h1>

        <div className={styles.stack}>
          <Section title="Нова витрата">
            {canAdd && data.period ? (
              <ExpenseForm
                categories={data.categories}
                defaultDate={
                  today >= data.period.startDate && today <= data.period.endDate
                    ? today
                    : data.period.startDate
                }
                minDate={data.period.startDate}
                maxDate={data.period.endDate}
              />
            ) : (
              <p className={styles.empty}>
                {isAdmin ? (
                  <>
                    Вкажіть період і додайте категорії в{" "}
                    <Link href="/settings" className={styles.link}>
                      налаштуваннях
                    </Link>
                    .
                  </>
                ) : (
                  "Керуючий ще не налаштував період і категорії."
                )}
              </p>
            )}
          </Section>

          <Section
            title="Витрати за день"
            description={`Разом: ${formatCurrency(data.dayTotal)}`}
          >
            <form method="get" className={styles.filter}>
              <Field label="Дата" name="date" type="date" defaultValue={date} />

              <Button type="submit" variant="secondary">
                Показати
              </Button>
            </form>

            {data.expenses.length === 0 ? (
              <p className={styles.empty}>За цей день витрат немає</p>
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
