"use client";

import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { ChevronLeft } from "lucide-react";
import ExpenseForm from "@/components/forms/ExpenseForm/ExpenseForm";
import GroupIcon from "@/components/ui/GroupIcon/GroupIcon";
import Toast from "@/components/ui/Toast/Toast";
import { useToast } from "@/hooks/useToast";
import { defaultLocale, intlLocales, isLocale } from "@/i18n/config";
import type { PickerGroup } from "@/lib/data/expenses";
import {
  getAmountBackQuery,
  getCategoryPreview,
  getExpenseStep,
  getGroupQuery,
  getVisibleGroups,
} from "@/lib/expense-steps";
import { formatDayLabel } from "@/lib/format";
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
  const toast = useToast();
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

    toast.show(
      date === today
        ? t("added")
        : t("addedFor", { day: formatDayLabel(date, intlLocale) }),
    );
  };

  return (
    <div className={styles.steps}>
      {step.kind === "groups" && (
        <>
          <h2 ref={headingRef} className={styles.title} tabIndex={-1}>
            {t("pickGroup")}
          </h2>

          <div className={styles.groups}>
            {getVisibleGroups(groups).map((group) => {
              const preview = getCategoryPreview(group, categoryUses);

              return (
                <button
                  key={group.id}
                  type="button"
                  className={styles.group}
                  onClick={() => openStep(getGroupQuery(group))}
                >
                  <span className={styles.groupIcon}>
                    <GroupIcon icon={group.icon} size={20} />
                  </span>
                  <span className={styles.groupName}>{group.name}</span>
                  <span className={styles.groupCategories}>
                    {preview.names.join(", ")}
                    {preview.more > 0 &&
                      `\u00a0· ${t("moreCategories", { count: preview.more })}`}
                  </span>
                </button>
              );
            })}
          </div>
        </>
      )}

      {step.kind === "categories" && (
        <>
          <div className={styles.header}>
            <button
              type="button"
              className={styles.back}
              aria-label={t("back")}
              onClick={() => goBack("")}
            >
              <ChevronLeft size={22} aria-hidden="true" />
            </button>
            <h2 ref={headingRef} className={styles.title} tabIndex={-1}>
              <GroupIcon
                icon={step.group.icon}
                size={20}
                className={styles.titleIcon}
              />
              {step.group.name}
            </h2>
          </div>

          <div className={styles.categories}>
            {step.group.categories.map((category) => (
              <button
                key={category.id}
                type="button"
                className={styles.category}
                onClick={() =>
                  openStep(`category=${encodeURIComponent(category.id)}`)
                }
              >
                {category.name}
              </button>
            ))}
          </div>
        </>
      )}

      {step.kind === "amount" && (
        <>
          <div className={styles.header}>
            <button
              type="button"
              className={styles.back}
              aria-label={t("back")}
              onClick={() => goBack(getAmountBackQuery(step.group))}
            >
              <ChevronLeft size={22} aria-hidden="true" />
            </button>
            <h2 ref={headingRef} className={styles.title} tabIndex={-1}>
              {step.category.name}
            </h2>
          </div>

          <ExpenseForm
            key={step.category.id}
            categoryId={step.category.id}
            today={today}
            minDate={minDate}
            onAdded={handleAdded}
          />
        </>
      )}

      <Toast message={toast.message} />
    </div>
  );
}
