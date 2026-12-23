import { describe, expect, it } from "vitest";
import type { PickerGroup } from "@/lib/data/expenses";
import {
  getAmountBackQuery,
  getExpenseStep,
  getGroupQuery,
} from "@/lib/expense-steps";

const groups: PickerGroup[] = [
  { id: "empty", name: "Порожній", icon: null, categories: [] },
  {
    id: "food",
    name: "Їжа",
    icon: "🍎",
    categories: [
      { id: "market", name: "Ринок" },
      { id: "cafe", name: "Кафе" },
    ],
  },
  {
    id: "car",
    name: "Авто",
    icon: "🚗",
    categories: [{ id: "fuel", name: "Пальне" }],
  },
];

describe("getExpenseStep", () => {
  it("без параметрів показує розділи", () => {
    expect(getExpenseStep(groups, null, null)).toEqual({ kind: "groups" });
  });

  it("за розділом показує його категорії з номером для кольору", () => {
    expect(getExpenseStep(groups, "food", null)).toMatchObject({
      kind: "categories",
      group: { id: "food" },
      groupIndex: 0,
    });
  });

  it("за категорією показує суму, навіть якщо розділ не вказано", () => {
    expect(getExpenseStep(groups, null, "fuel")).toMatchObject({
      kind: "amount",
      group: { id: "car" },
      groupIndex: 1,
      category: { name: "Пальне" },
    });
  });

  it("видалений розділ чи категорія повертають до розділів", () => {
    expect(getExpenseStep(groups, "gone", null)).toEqual({ kind: "groups" });
    expect(getExpenseStep(groups, null, "gone")).toEqual({ kind: "groups" });
    expect(getExpenseStep(groups, "empty", null)).toEqual({ kind: "groups" });
  });
});

describe("getGroupQuery", () => {
  it("розділ з однією категорією веде одразу до суми", () => {
    expect(getGroupQuery(groups[2]!)).toBe("category=fuel");
    expect(getGroupQuery(groups[1]!)).toBe("group=food");
  });
});

describe("getAmountBackQuery", () => {
  it("з суми повертає до категорій, а для однієї категорії — до розділів", () => {
    expect(getAmountBackQuery(groups[1]!)).toBe("group=food");
    expect(getAmountBackQuery(groups[2]!)).toBe("");
  });
});
