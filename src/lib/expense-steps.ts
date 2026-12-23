import type { PickerGroup } from "@/lib/data/expenses";

type Category = PickerGroup["categories"][number];

// Крок додавання витрати визначає адреса: ?group=… чи ?category=…
export type ExpenseStep =
  | { kind: "groups" }
  | { kind: "categories"; group: PickerGroup; groupIndex: number }
  | {
      kind: "amount";
      group: PickerGroup;
      groupIndex: number;
      category: Category;
    };

// Розділи без категорій не показуємо: витрату туди не запишеш
export function getVisibleGroups(groups: PickerGroup[]): PickerGroup[] {
  return groups.filter((group) => group.categories.length > 0);
}

// Невідомий id (розділ чи категорію вже видалили) повертає до розділів
export function getExpenseStep(
  groups: PickerGroup[],
  groupId: string | null,
  categoryId: string | null,
): ExpenseStep {
  const visible = getVisibleGroups(groups);

  if (categoryId) {
    for (const [groupIndex, group] of visible.entries()) {
      const category = group.categories.find((item) => item.id === categoryId);

      if (category) {
        return { kind: "amount", group, groupIndex, category };
      }
    }
  }

  if (groupId) {
    const groupIndex = visible.findIndex((group) => group.id === groupId);
    const group = visible[groupIndex];

    if (group) {
      return { kind: "categories", group, groupIndex };
    }
  }

  return { kind: "groups" };
}

// Розділ з однією категорією веде одразу до суми
export function getGroupQuery(group: PickerGroup): string {
  const [onlyCategory] = group.categories;

  return group.categories.length === 1 && onlyCategory
    ? `category=${encodeURIComponent(onlyCategory.id)}`
    : `group=${encodeURIComponent(group.id)}`;
}

// Куди веде «Назад» з екрана суми: до категорій або, якщо категорія одна, до розділів
export function getAmountBackQuery(group: PickerGroup): string {
  return group.categories.length > 1
    ? `group=${encodeURIComponent(group.id)}`
    : "";
}
