import type { CSSProperties } from "react";
import { MessageSquare, Tag } from "lucide-react";
import { deleteExpenseAction } from "@/actions/expenses";
import ExpenseEditForm from "@/components/forms/ExpenseEditForm/ExpenseEditForm";
import IdForm from "@/components/forms/IdForm/IdForm";
import type { PickerGroup } from "@/lib/data/expenses";
import type { MonthDay } from "@/lib/data/month-expenses";
import { formatCurrency } from "@/lib/format";

import styles from "./DayGroup.module.css";

type DayGroupProps = {
  day: MonthDay;
  groups: PickerGroup[];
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

// Стабільний відтінок (0–359) для категорії, щоб колір іконки не змінювався
const getHue = (value: string): number => {
  let hash = 0;

  for (const char of value) {
    hash = (hash * 31 + char.charCodeAt(0)) % 360;
  }

  return hash;
};

export default function DayGroup({
  day,
  groups,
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

      <ul className={styles.list}>
        {day.expenses.map((expense) => (
          <li key={expense.id} className={styles.row}>
            <span className={styles.time}>{expense.time}</span>

            <span
              className={styles.icon}
              style={
                {
                  "--tone": getHue(expense.groupId ?? expense.categoryId),
                } as CSSProperties
              }
              aria-hidden="true"
            >
              {expense.icon ?? <Tag size={22} />}
            </span>

            <span className={styles.name}>{expense.categoryName}</span>

            <span className={styles.amount}>
              {formatCurrency(expense.amount, locale)}
            </span>

            <div className={styles.actions}>
              {expense.canEdit && (
                <ExpenseEditForm
                  expense={expense}
                  groups={groups}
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
            </div>

            {expense.comment && (
              <p className={styles.comment} title={expense.comment}>
                <MessageSquare
                  size={14}
                  className={styles.commentIcon}
                  aria-hidden="true"
                />
                <span className={styles.commentText}>{expense.comment}</span>
              </p>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
