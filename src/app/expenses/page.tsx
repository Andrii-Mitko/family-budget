import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { deleteExpenseAction } from "@/actions/expenses";
import ExpenseRow from "@/components/expenses/ExpenseRow/ExpenseRow";
import ExpenseEditForm from "@/components/forms/ExpenseEditForm/ExpenseEditForm";
import IdForm from "@/components/forms/IdForm/IdForm";
import PageHeader from "@/components/layout/PageHeader/PageHeader";
import { getIntlLocale } from "@/i18n/server";
import { getExpensesPageData } from "@/lib/data/expenses";
import { formatCurrency, getTodayIso } from "@/lib/format";
import { getPreviousPeriod } from "@/lib/period";
import { canManageSettings } from "@/lib/permissions";
import { requireUser } from "@/lib/session";
import ExpenseSteps from "./_components/ExpenseSteps/ExpenseSteps";
import styles from "./page.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("expenses");

  return { title: `${t("title")} — Family Budget` };
}

// Як вкладка "Витрати" в застосунку: кроки зверху, сьогоднішні записи внизу
export default async function ExpensesPage() {
  const [t, tc, user, locale] = await Promise.all([
    getTranslations("expenses"),
    getTranslations("common"),
    requireUser(),
    getIntlLocale(),
  ]);
  const data = await getExpensesPageData(user, {
    locale,
    uncategorizedLabel: t("uncategorized"),
  });
  const isAdmin = canManageSettings(user.role);

  const today = getTodayIso();
  // Записувати можна в поточний і минулий місяць, як у застосунку
  const minDate = getPreviousPeriod(today).startDate;

  return (
    <main className={styles.main}>
      <div className={`container ${styles.content}`}>
        <PageHeader title={t("title")} />

        {/* Від 1024px — кроки ліворуч, сьогоднішні записи праворуч */}
        <div className={styles.columns}>
          <div className={styles.form}>
            {data.groups.length > 0 ? (
              <ExpenseSteps
                groups={data.groups}
                categoryUses={data.categoryUses}
                today={today}
                minDate={minDate}
              />
            ) : (
              <p className={styles.empty}>
                {t("noCategories")}{" "}
                {isAdmin ? (
                  <Link href="/settings/categories" className={styles.link}>
                    {t("addInSettings")}
                  </Link>
                ) : (
                  t("askAdmin")
                )}
              </p>
            )}
          </div>

          <section className={styles.today}>
            <header className={styles.todayHeader}>
              <h2 className={styles.todayTitle}>{t("today")}</h2>
              <span className={styles.todayTotal}>
                {t("todayTotal", {
                  total: formatCurrency(data.dayTotal, locale),
                })}
              </span>
            </header>

            {data.expenses.length === 0 ? (
              <p className={styles.empty}>{t("noExpenses")}</p>
            ) : (
              <ul>
                {data.expenses.map((expense) => (
                  <ExpenseRow
                    key={expense.id}
                    title={expense.categoryName}
                    meta={[expense.time, expense.authorName, expense.comment]
                      .filter(Boolean)
                      .join(" · ")}
                    amount={formatCurrency(expense.amount, locale)}
                    actions={
                      <>
                        {expense.canEdit && (
                          <ExpenseEditForm
                            expense={expense}
                            groups={data.groups}
                            categoryUses={data.categoryUses}
                            today={today}
                            labels={{
                              edit: t("editExpense"),
                              amount: t("amount"),
                              date: t("date"),
                              category: t("category"),
                              cancel: tc("cancel"),
                              save: tc("save"),
                            }}
                          />
                        )}

                        {expense.canDelete && (
                          <IdForm
                            action={deleteExpenseAction}
                            id={expense.id}
                            label={t("deleteExpense")}
                            variant="danger"
                            icon="trash"
                            bare
                            confirm={{
                              title: t("deleteTitle"),
                              text: `${expense.categoryName} · ${formatCurrency(expense.amount, locale)}`,
                              confirm: t("deleteConfirm"),
                              cancel: tc("cancel"),
                            }}
                          />
                        )}
                      </>
                    }
                  />
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
