"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useTranslations } from "next-intl";
import { Pencil } from "lucide-react";
import { updateExpenseAction } from "@/actions/expenses";
import CategoryGrid from "@/components/expenses/CategoryGrid/CategoryGrid";
import GroupGrid from "@/components/expenses/GroupGrid/GroupGrid";
import StepHeader from "@/components/expenses/StepHeader/StepHeader";
import ExpenseFields from "@/components/forms/ExpenseFields/ExpenseFields";
import Button from "@/components/ui/Button/Button";
import GroupIcon from "@/components/ui/GroupIcon/GroupIcon";
import IconButton from "@/components/ui/IconButton/IconButton";
import Sheet from "@/components/ui/Sheet/Sheet";
import { useFormAction } from "@/hooks/useFormAction";
import type { ExpenseListItem, PickerGroup } from "@/lib/data/expenses";
import { getExpenseStep, getVisibleGroups } from "@/lib/expense-steps";
import type { FormState } from "@/lib/form-state";
import { showToast } from "@/lib/toast";
import styles from "./ExpenseEditForm.module.css";

type Labels = {
  edit: string;
  amount: string;
  date: string;
  category: string;
  cancel: string;
  save: string;
};

type ExpenseEditFormProps = {
  expense: ExpenseListItem;
  groups: PickerGroup[];
  // YYYY-MM-DD: верхня межа дати
  today: string;
  // Частота категорій для підпису під плитками розділів
  categoryUses: Record<string, number>;
  labels: Labels;
};

// Редагування як додавання: одразу сума, коментар і дата, а «Змінити категорію»
// веде через ті самі розділи й категорії. Усе у вікні поверх сторінки
export default function ExpenseEditForm({
  expense,
  groups,
  today,
  categoryUses,
  labels,
}: ExpenseEditFormProps) {
  const t = useTranslations("expenses");
  const tc = useTranslations("common");
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <IconButton
        type="button"
        label={labels.edit}
        size="sm"
        variant="ghost"
        onClick={() => setIsOpen(true)}
      >
        <Pencil size={18} aria-hidden="true" />
      </IconButton>

      <Sheet
        open={isOpen}
        onClose={() => setIsOpen(false)}
        title={labels.edit}
        closeLabel={tc("close")}
      >
        {/* Вміст створюється заново при кожному відкритті: старі помилки не лишаються */}
        {isOpen && (
          <EditSteps
            expense={expense}
            groups={groups}
            today={today}
            categoryUses={categoryUses}
            labels={labels}
            onCancel={() => setIsOpen(false)}
            onSaved={() => {
              setIsOpen(false);
              showToast(t("saved"));
            }}
          />
        )}
      </Sheet>
    </>
  );
}

type Step =
  | { kind: "form" }
  | { kind: "groups" }
  | { kind: "categories"; groupId: string };

type EditStepsProps = ExpenseEditFormProps & {
  onCancel: () => void;
  onSaved: () => void;
};

const initialState: FormState = {};

function EditSteps({
  expense,
  groups,
  today,
  categoryUses,
  labels,
  onCancel,
  onSaved,
}: EditStepsProps) {
  const t = useTranslations("expenses");
  const [step, setStep] = useState<Step>({ kind: "form" });
  const [categoryId, setCategoryId] = useState(expense.categoryId);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const changeRef = useRef<HTMLButtonElement>(null);
  const shownStepRef = useRef<Step["kind"] | null>(null);

  const [state, formAction, isPending] = useFormAction(
    async (prevState: FormState, formData: FormData): Promise<FormState> => {
      const result = await updateExpenseAction(prevState, formData);

      if (result.success) {
        onSaved();
      }

      return result;
    },
    initialState,
  );

  const visibleGroups = getVisibleGroups(groups);
  // Прихованої категорії немає серед плиток: тоді лишаємо її назву як є
  const found = getExpenseStep(groups, null, categoryId);
  const current = found.kind === "amount" ? found : null;
  const openedGroup =
    step.kind === "categories"
      ? visibleGroups.find((group) => group.id === step.groupId)
      : undefined;

  // Після переходу фокус на заголовок кроку, а після вибору — на «Змінити категорію»
  useEffect(() => {
    if (shownStepRef.current !== null && shownStepRef.current !== step.kind) {
      if (step.kind === "form") {
        changeRef.current?.focus();
      } else {
        headingRef.current?.focus();
      }
    }

    shownStepRef.current = step.kind;
  }, [step]);

  const pickCategory = (id: string) => {
    setCategoryId(id);
    setStep({ kind: "form" });
  };

  // Розділ з однією категорією: одразу назад до суми з цією категорією
  const openGroup = (group: PickerGroup) => {
    const [onlyCategory] = group.categories;

    if (group.categories.length === 1 && onlyCategory) {
      pickCategory(onlyCategory.id);
      return;
    }

    setStep({ kind: "categories", groupId: group.id });
  };

  const errors = state.fieldErrors ?? {};
  const values = state.values ?? {};

  return (
    <>
      {/* Форма лишається на сторінці й під час вибору категорії, тож введене не губиться */}
      <form
        action={formAction}
        className={styles.form}
        // Рамки полів — кольором розділу, як у статистиці
        style={
          current
            ? ({ "--field-tone": current.group.color } as CSSProperties)
            : undefined
        }
        hidden={step.kind !== "form"}
        noValidate
      >
        <input type="hidden" name="id" value={expense.id} />
        <input type="hidden" name="categoryId" value={categoryId} />

        <div className={styles.category}>
          <span className={styles.categoryLabel}>{labels.category}</span>
          <div className={styles.categoryRow}>
            <span className={styles.categoryName}>
              <span
                className={styles.categoryIcon}
                style={{ color: current?.group.color }}
              >
                <GroupIcon icon={current?.group.icon ?? null} size={18} />
              </span>
              {current?.category.name ?? expense.categoryName}
            </span>
            <button
              ref={changeRef}
              type="button"
              className={styles.change}
              onClick={() => setStep({ kind: "groups" })}
            >
              {t("changeCategory")}
            </button>
          </div>
        </div>

        <ExpenseFields
          amount={values.amount ?? String(expense.amount)}
          comment={values.comment ?? expense.comment ?? ""}
          date={values.date ?? expense.date}
          max={today}
          errors={{
            amount: errors.amount?.[0],
            comment: errors.comment?.[0],
            date: errors.date?.[0],
          }}
        />

        {errors.categoryId?.[0] && (
          <p className={styles.error} role="alert">
            {errors.categoryId[0]}
          </p>
        )}

        {state.error && (
          <p className={styles.error} role="alert">
            {state.error}
          </p>
        )}

        <div className={styles.actions}>
          <Button type="button" variant="secondary" onClick={onCancel}>
            {labels.cancel}
          </Button>
          <Button type="submit" disabled={isPending}>
            {labels.save}
          </Button>
        </div>
      </form>

      {step.kind === "groups" && (
        <div className={styles.picker}>
          <StepHeader
            title={t("pickGroup")}
            onBack={() => setStep({ kind: "form" })}
            backLabel={t("back")}
            headingRef={headingRef}
          />
          <GroupGrid
            groups={visibleGroups}
            categoryUses={categoryUses}
            selectedId={current?.group.id}
            onSelect={openGroup}
            compact
          />
        </div>
      )}

      {step.kind === "categories" && openedGroup && (
        <div className={styles.picker}>
          <StepHeader
            title={openedGroup.name}
            icon={openedGroup.icon}
            iconColor={openedGroup.color}
            onBack={() => setStep({ kind: "groups" })}
            backLabel={t("back")}
            headingRef={headingRef}
          />
          <CategoryGrid
            categories={openedGroup.categories}
            color={openedGroup.color}
            selectedId={categoryId}
            onSelect={(category) => pickCategory(category.id)}
          />
        </div>
      )}
    </>
  );
}
