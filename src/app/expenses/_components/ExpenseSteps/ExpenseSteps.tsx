"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import CategoryGrid from "@/components/expenses/CategoryGrid/CategoryGrid";
import GroupGrid from "@/components/expenses/GroupGrid/GroupGrid";
import StepHeader from "@/components/expenses/StepHeader/StepHeader";
import ExpenseForm from "@/components/forms/ExpenseForm/ExpenseForm";
import { defaultLocale, intlLocales, isLocale } from "@/i18n/config";
import type { PickerGroup } from "@/lib/data/expenses";
import {
  getAmountBackQuery,
  getExpenseStep,
  getGroupQuery,
  getVisibleGroups,
} from "@/lib/expense-steps";
import { formatDayLabel } from "@/lib/format";
import { showToast } from "@/lib/toast";
import styles from "./ExpenseSteps.module.css";

type ExpenseStepsProps = {
  groups: PickerGroup[];
  // Частота категорій для підпису під плиткою розділу
  categoryUses: Record<string, number>;
  // YYYY-MM-DD
  today: string;
  minDate: string;
};

// Скільки кроків ми поклали в історію браузера поверх самої сторінки
const getDepth = (): number => {
  const state: unknown = window.history.state;

  return state &&
    typeof state === "object" &&
    "expenseStep" in state &&
    typeof state.expenseStep === "number"
    ? state.expenseStep
    : 0;
};

// Додавання як у застосунку: розділ → категорія → сума. Кроки живуть в адресі
// (?group=, ?category=) без перезавантаження, тож працює й «Назад» браузера
export default function ExpenseSteps({
  groups,
  categoryUses,
  today,
  minDate,
}: ExpenseStepsProps) {
  const t = useTranslations("expenses");
  const locale = useLocale();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const shownStepRef = useRef<string | null>(null);

  const step = getExpenseStep(
    groups,
    searchParams.get("group"),
    searchParams.get("category"),
  );
  const intlLocale = intlLocales[isLocale(locale) ? locale : defaultLocale];

  const stepKey =
    step.kind === "groups"
      ? "groups"
      : step.kind === "categories"
        ? `group:${step.group.id}`
        : `category:${step.category.id}`;

  // Після переходу фокус на заголовок кроку, щоб клавіатура й читачі екрана
  // не губилися. На екрані суми фокус бере саме поле суми
  useEffect(() => {
    if (shownStepRef.current !== null && step.kind !== "amount") {
      headingRef.current?.focus();
    }

    shownStepRef.current = stepKey;
  }, [stepKey, step.kind]);

  const urlFor = (query: string) => (query ? `${pathname}?${query}` : pathname);

  const openStep = (query: string) => {
    window.history.pushState(
      { expenseStep: getDepth() + 1 },
      "",
      urlFor(query),
    );
  };

  // Якщо крок відкрили тут — як «Назад» браузера, інакше одразу на крок вище
  const goBack = (parentQuery: string) => {
    if (getDepth() > 0) {
      window.history.back();
      return;
    }

    window.history.replaceState(null, "", urlFor(parentQuery));
  };

  const handleAdded = (date: string) => {
    const depth = getDepth();

    if (depth > 0) {
      window.history.go(-depth);
    } else {
      window.history.replaceState(null, "", pathname);
    }

    showToast(
      date === today
        ? t("added")
        : t("addedFor", { day: formatDayLabel(date, intlLocale) }),
    );
  };

  return (
    <div
      className={styles.steps}
      // Рамки полів суми, коментаря й дати — кольором розділу, як у статистиці
      style={
        step.kind === "amount"
          ? ({ "--field-tone": step.group.color } as CSSProperties)
          : undefined
      }
    >
      {step.kind === "groups" && (
        <>
          <StepHeader
            title={t("pickGroup")}
            backLabel={t("back")}
            headingRef={headingRef}
          />
          <GroupGrid
            groups={getVisibleGroups(groups)}
            categoryUses={categoryUses}
            onSelect={(group) => openStep(getGroupQuery(group))}
          />
        </>
      )}

      {step.kind === "categories" && (
        <>
          <StepHeader
            title={step.group.name}
            icon={step.group.icon}
            iconColor={step.group.color}
            onBack={() => goBack("")}
            backLabel={t("back")}
            headingRef={headingRef}
          />
          <CategoryGrid
            categories={step.group.categories}
            color={step.group.color}
            onSelect={(category) =>
              openStep(`category=${encodeURIComponent(category.id)}`)
            }
          />
        </>
      )}

      {step.kind === "amount" && (
        <>
          <StepHeader
            title={step.category.name}
            onBack={() => goBack(getAmountBackQuery(step.group))}
            backLabel={t("back")}
            headingRef={headingRef}
          />

          <ExpenseForm
            key={step.category.id}
            categoryId={step.category.id}
            today={today}
            minDate={minDate}
            onAdded={handleAdded}
          />
        </>
      )}
    </div>
  );
}
