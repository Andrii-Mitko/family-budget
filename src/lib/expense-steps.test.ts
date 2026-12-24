import { describe, expect, it } from "vitest";
import type { PickerGroup } from "@/lib/data/expenses";
import {
  getAmountBackQuery,
  getCategoryPreview,
  getExpenseStep,
  getGroupQuery,
} from "@/lib/expense-steps";

const groups: PickerGroup[] = [
  {
    id: "empty",
    name: "Порожній",
    icon: null,
    color: "#9a7bff",
    categories: [],
  },
  {
    id: "food",
    name: "Їжа",
    icon: "🍎",
    color: "#22d3ee",
    categories: [
      { id: "market", name: "Ринок" },
      { id: "cafe", name: "Кафе" },
    ],
  },
  {
    id: "car",
    name: "Авто",
    icon: "🚗",
    color: "#f472b6",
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

describe("getCategoryPreview", () => {
  const many: PickerGroup = {
    id: "shop",
    name: "Покупки",
    icon: null,
    color: "#fb923c",
    categories: ["А", "Б", "В", "Г", "Д"].map((name) => ({
      id: name,
      name,
    })),
  };

  it("спершу найчастіші, далі як у списку, решта — числом", () => {
    expect(getCategoryPreview(many, { Д: 5, Б: 2, В: 2 })).toEqual({
      names: ["Д", "Б", "В"],
      more: 2,
    });
  });

  it("без витрат показує перші за списком", () => {
    expect(getCategoryPreview(many, {})).toEqual({
      names: ["А", "Б", "В"],
      more: 2,
    });
    expect(getCategoryPreview(groups[1]!, {})).toEqual({
      names: ["Ринок", "Кафе"],
      more: 0,
    });
  });
});
