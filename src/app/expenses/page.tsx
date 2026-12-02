import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { deleteExpenseAction } from "@/actions/expenses";
import CategoryPicker from "@/components/forms/CategoryPicker/CategoryPicker";
import Header from "@/components/layout/Header/Header";
import ItemRow from "@/components/ui/ItemRow/ItemRow";
import Section from "@/components/ui/Section/Section";
import { getExpensesPageData } from "@/lib/data/expenses";
import { formatCurrency, getTodayIso } from "@/lib/format";
import { canManageSettings } from "@/lib/permissions";
import { requireUser } from "@/lib/session";
import IdForm from "@/components/forms/IdForm/IdForm";
import { getIntlLocale } from "@/i18n/server";
import ExpenseEditForm from "@/components/forms/ExpenseEditForm/ExpenseEditForm";
import styles from "./page.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("expenses");

  return { title: `${t("title")} — Family Budget` };
}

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

  return (
    <main className={styles.main}>
      <div className="container">
        <Header displayName={user.displayName} />

        <Link href="/" className={styles.back}>
          {tc("back")}
        </Link>

        <h1 className={styles.title}>{t("title")}</h1>

        <div className={styles.stack}>
          <Section title={t("pickCategory")} defaultOpen>
            {data.groups.length > 0 ? (
              <CategoryPicker groups={data.groups} today={getTodayIso()} />
            ) : (
              <p className={styles.empty}>
                {t("noCategories")}{" "}
                {isAdmin ? (
                  <Link href="/settings" className={styles.link}>
                    {t("addInSettings")}
                  </Link>
                ) : (
                  t("askAdmin")
                )}
              </p>
            )}
          </Section>

          <Section
            title={t("today")}
            description={t("todayTotal", {
              total: formatCurrency(data.dayTotal),
            })}
            defaultOpen
          >
            {data.expenses.length === 0 ? (
              <p className={styles.empty}>{t("noExpenses")}</p>
            ) : (
              <ul>
                {data.expenses.map((expense) => (
                  <ItemRow
                    key={expense.id}
                    title={expense.categoryName}
                    meta={`${formatCurrency(expense.amount)} · ${expense.authorName}, ${expense.time}`}
                  >
                    {expense.canEdit && (
                      <ExpenseEditForm
                        expense={expense}
                        groups={data.groups}
                        today={getTodayIso()}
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
                        confirm={{
                          title: t("deleteTitle"),
                          text: `${expense.categoryName} · ${formatCurrency(expense.amount)}`,
                          confirm: t("deleteConfirm"),
                          cancel: tc("cancel"),
                        }}
                      />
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
