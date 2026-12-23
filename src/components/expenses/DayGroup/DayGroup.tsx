import { deleteExpenseAction } from "@/actions/expenses";
import ExpenseRow from "@/components/expenses/ExpenseRow/ExpenseRow";
import ExpenseEditForm from "@/components/forms/ExpenseEditForm/ExpenseEditForm";
import IdForm from "@/components/forms/IdForm/IdForm";
import type { PickerGroup } from "@/lib/data/expenses";
import type { MonthDay } from "@/lib/data/month-expenses";
import { formatCurrency } from "@/lib/format";
import styles from "./DayGroup.module.css";

type DayGroupProps = {
  day: MonthDay;
  groups: PickerGroup[];
  // Частота категорій для підпису під плитками у вікні редагування
  categoryUses: Record<string, number>;
  today: string;
  // Тег для Intl: uk-UA або en-US
  locale: string;
  labels: {
    edit: string;
    delete: string;
    deleteTitle: string;
    deleteText: string;
    deleteConfirm: string;
    amount: string;
    date: string;
    category: string;
    cancel: string;
    save: string;
  };
};

// День у вкладці "Місяць": підпис і сума, нижче записи як у застосунку
export default function DayGroup({
  day,
  groups,
  categoryUses,
  today,
  locale,
  labels,
}: DayGroupProps) {
  return (
    <section className={styles.group}>
      <header className={styles.header}>
        <h2 className={styles.date}>{day.label}</h2>
        <span className={styles.total}>
          {formatCurrency(day.total, locale)}
        </span>
      </header>

      <ul>
        {day.expenses.map((expense) => (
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
                    groups={groups}
                    categoryUses={categoryUses}
                    today={today}
                    labels={{
                      edit: labels.edit,
                      amount: labels.amount,
                      date: labels.date,
                      category: labels.category,
                      cancel: labels.cancel,
                      save: labels.save,
                    }}
                  />
                )}

                {expense.canDelete && (
                  <IdForm
                    action={deleteExpenseAction}
                    id={expense.id}
                    label={labels.delete}
                    variant="danger"
                    icon="trash"
                    bare
                    confirm={{
                      title: labels.deleteTitle,
                      text: `${expense.categoryName} · ${formatCurrency(expense.amount, locale)}`,
                      confirm: labels.deleteConfirm,
                      cancel: labels.cancel,
                    }}
                  />
                )}
              </>
            }
          />
        ))}
      </ul>
    </section>
  );
}
