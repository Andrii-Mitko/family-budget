import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Замість MongoDB — маленька база в пам'яті з тими запитами, які робить period-history
type Doc = Record<string, unknown> & { _id: string };
type Filter = Record<string, unknown>;

const db = vi.hoisted(() => ({
  budgetItems: [] as Doc[],
  snapshots: [] as Doc[],
  income: [] as Doc[],
  expenses: [] as Doc[],
  bulkWriteError: null as unknown,
  nextId: 1,
}));

const fake = vi.hoisted(() => {
  const matches = (doc: Doc, filter: Filter): boolean =>
    Object.entries(filter).every(([key, condition]) => {
      if (condition && typeof condition === "object" && "$in" in condition) {
        return (condition.$in as unknown[])
          .map(String)
          .includes(String(doc[key]));
      }

      if (condition && typeof condition === "object" && "$ne" in condition) {
        return doc[key] !== condition.$ne;
      }

      return String(doc[key]) === String(condition);
    });

  const query = (source: () => Doc[], filter: Filter, single: boolean) => {
    let order: [string, number] | undefined;

    const chain = {
      sort(spec: Record<string, number>) {
        order = Object.entries(spec)[0];
        return chain;
      },
      select() {
        return chain;
      },
      async lean() {
        const list = source()
          .filter((doc) => matches(doc, filter))
          .map((doc) => ({ ...doc }));

        if (order) {
          const [key, direction] = order;
          list.sort((a, b) =>
            String(a[key]) < String(b[key]) ? -direction : direction,
          );
        }

        return single ? (list[0] ?? null) : list;
      },
    };

    return chain;
  };

  const newId = () => `id-${db.nextId++}`;

  return { matches, query, newId };
});

vi.mock("@/lib/db", () => ({ connectDB: async () => undefined }));

vi.mock("@/models/BudgetItem", () => ({
  BudgetItem: {
    findOne: (filter: Filter) => fake.query(() => db.budgetItems, filter, true),
    find: (filter: Filter) => fake.query(() => db.budgetItems, filter, false),
  },
}));

vi.mock("@/models/PeriodSnapshot", () => ({
  PeriodSnapshot: {
    find: (filter: Filter) => fake.query(() => db.snapshots, filter, false),
    findOne: (filter: Filter) => fake.query(() => db.snapshots, filter, true),
    async bulkWrite(
      operations: {
        updateOne: {
          filter: Filter;
          update: { $setOnInsert: Filter };
          upsert: boolean;
        };
      }[],
    ) {
      if (db.bulkWriteError) {
        throw db.bulkWriteError;
      }

      for (const { updateOne } of operations) {
        if (!db.snapshots.some((doc) => fake.matches(doc, updateOne.filter))) {
          db.snapshots.push({
            _id: fake.newId(),
            ...updateOne.filter,
            ...updateOne.update.$setOnInsert,
          });
        }
      }
    },
    async updateOne(filter: Filter, update: { $set: Filter }) {
      const doc = db.snapshots.find((item) => fake.matches(item, filter));

      if (doc) {
        Object.assign(doc, update.$set);
      }
    },
  },
}));

vi.mock("@/models/IncomeEntry", () => ({
  IncomeEntry: {
    async updateOne(filter: Filter, update: { $setOnInsert: Filter }) {
      if (!db.income.some((doc) => fake.matches(doc, filter))) {
        db.income.push({
          _id: fake.newId(),
          ...filter,
          ...update.$setOnInsert,
        });
      }
    },
    async findOne(filter: Filter) {
      const doc = db.income.find((item) => fake.matches(item, filter));

      if (!doc) {
        return null;
      }

      // Як документ mongoose: змінюємо поля і зберігаємо
      return Object.assign(
        { ...doc },
        {
          async save(this: Doc) {
            Object.assign(doc, this);
          },
        },
      );
    },
  },
}));

vi.mock("@/lib/data/budget", () => ({
  async getPeriodEntries(
    familyId: unknown,
    range: { startDate: string; endDate: string },
  ) {
    const inRange = (doc: Doc) =>
      String(doc.familyId) === String(familyId) &&
      String(doc.date) >= range.startDate &&
      String(doc.date) <= range.endDate;

    return {
      entryIncome: db.income
        .filter(inRange)
        .reduce((sum, doc) => sum + Number(doc.amount), 0),
      expenses: db.expenses
        .filter(inRange)
        .map((doc) => ({ date: String(doc.date), amount: Number(doc.amount) })),
    };
  },
}));

const { closePastPeriods, syncPreviousCarryover } =
  await import("@/lib/period-history");

const FAMILY = "64b7f0c2a1b2c3d4e5f60718";
const TODAY = "2026-12-17";

const addItem = (
  type: "income" | "fixed",
  title: string,
  amount: number,
  createdAt: string,
) =>
  db.budgetItems.push({
    _id: fake.newId(),
    familyId: FAMILY,
    type,
    title,
    amount,
    createdAt: new Date(`${createdAt}T09:00:00Z`),
  });

const addExpense = (date: string, amount: number) =>
  db.expenses.push({ _id: fake.newId(), familyId: FAMILY, date, amount });

const carryover = (from: string) =>
  db.income.find((doc) => doc.carryoverFrom === from);

beforeEach(() => {
  db.budgetItems = [];
  db.snapshots = [];
  db.income = [];
  db.expenses = [];
  db.bulkWriteError = null;
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(`${TODAY}T10:00:00Z`));

  // Сім'я почала вести бюджет у жовтні
  addItem("income", "Зарплата", 30_000, "2026-10-05");
  addItem("fixed", "Оренда", 10_000, "2026-10-05");
});

afterEach(() => {
  vi.useRealTimers();
});

describe("closePastPeriods", () => {
  it("закриває минулі місяці й переносить залишок ланцюжком", async () => {
    addExpense("2026-10-10", 5_000);
    addExpense("2026-11-15", 25_000);

    await closePastPeriods(FAMILY);

    expect(db.snapshots.map((doc) => doc.from).sort()).toEqual([
      "2026-10-01",
      "2026-11-01",
    ]);

    // Жовтень: 30 000 − 10 000 − 5 000
    expect(carryover("2026-10-01")).toMatchObject({
      amount: 15_000,
      date: "2026-11-01",
      title: "Залишок з минулого місяця",
    });

    // Листопад уже з переносом із жовтня: 30 000 + 15 000 − 10 000 − 25 000
    expect(carryover("2026-11-01")).toMatchObject({
      amount: 10_000,
      date: "2026-12-01",
    });
  });

  it("перевитрату переносить мінусом", async () => {
    addExpense("2026-10-10", 20_000);
    addExpense("2026-11-15", 25_000);

    await closePastPeriods(FAMILY);

    // Жовтень: 30 000 − 10 000 − 20 000 = 0, переносити нічого
    expect(carryover("2026-10-01")).toBeUndefined();
    expect(carryover("2026-11-01")).toMatchObject({
      amount: -5_000,
      title: "Перевитрата минулого місяця",
    });
  });

  it("округлює перенос до копійок", async () => {
    // Без округлення тут вийшло б 0.2000000000007276
    addExpense("2026-10-03", 19_999.7);
    addExpense("2026-10-04", 0.1);

    await closePastPeriods(FAMILY);

    expect(carryover("2026-10-01")?.amount).toBe(0.2);
  });

  it("повторний виклик нічого не дублює й не переписує", async () => {
    addExpense("2026-11-15", 25_000);
    await closePastPeriods(FAMILY);

    addExpense("2026-11-20", 1_000);
    await closePastPeriods(FAMILY);

    expect(db.snapshots).toHaveLength(2);
    expect(db.income).toHaveLength(2);
    expect(carryover("2026-11-01")?.amount).toBe(15_000);
  });

  it("не повертає перенос, який користувач видалив", async () => {
    await closePastPeriods(FAMILY);
    db.income = db.income.filter((doc) => doc.carryoverFrom !== "2026-11-01");

    await closePastPeriods(FAMILY);

    expect(carryover("2026-11-01")).toBeUndefined();
  });

  it("у знімок місяця беруть лише статті, що вже існували", async () => {
    addItem("fixed", "Інтернет", 500, "2026-11-10");

    await closePastPeriods(FAMILY);

    const titlesOf = (from: string) =>
      (db.snapshots.find((doc) => doc.from === from)?.items as Doc[]).map(
        (item) => item.title,
      );

    expect(titlesOf("2026-10-01")).toEqual(["Зарплата", "Оренда"]);
    expect(titlesOf("2026-11-01")).toEqual(["Зарплата", "Оренда", "Інтернет"]);
    // Листопад: 30 000 + 20 000 (з жовтня) − 10 000 − 500
    expect(carryover("2026-11-01")?.amount).toBe(39_500);
  });

  it("без постійних статей нічого не закриває", async () => {
    db.budgetItems = [];

    await closePastPeriods(FAMILY);

    expect(db.snapshots).toHaveLength(0);
    expect(db.income).toHaveLength(0);
  });

  it("паралельне створення знімка не ламає закриття", async () => {
    db.bulkWriteError = Object.assign(new Error("duplicate"), { code: 11000 });

    await expect(closePastPeriods(FAMILY)).resolves.toBeUndefined();
  });

  it("інша помилка бази не ховається", async () => {
    db.bulkWriteError = new Error("connection lost");

    await expect(closePastPeriods(FAMILY)).rejects.toThrow("connection lost");
  });
});

describe("syncPreviousCarryover", () => {
  it("правка минулого місяця перераховує перенос у поточний", async () => {
    addExpense("2026-11-15", 25_000);
    await closePastPeriods(FAMILY);

    addExpense("2026-11-20", 12_000);
    await syncPreviousCarryover(FAMILY, ["2026-11-20"], TODAY);

    expect(carryover("2026-11-01")).toMatchObject({
      amount: 3_000,
      title: "Залишок з минулого місяця",
    });

    addExpense("2026-11-21", 5_000);
    await syncPreviousCarryover(FAMILY, ["2026-11-21"], TODAY);

    expect(carryover("2026-11-01")).toMatchObject({
      amount: -2_000,
      title: "Перевитрата минулого місяця",
    });
  });

  it("правка поточного місяця перенос не чіпає", async () => {
    await closePastPeriods(FAMILY);
    const before = carryover("2026-11-01")?.amount;

    addExpense("2026-12-05", 7_000);
    await syncPreviousCarryover(FAMILY, ["2026-12-05"], TODAY);

    expect(carryover("2026-11-01")?.amount).toBe(before);
  });

  it("видалений користувачем перенос не відновлюється", async () => {
    await closePastPeriods(FAMILY);
    db.income = db.income.filter((doc) => doc.carryoverFrom !== "2026-11-01");

    addExpense("2026-11-20", 1_000);
    await syncPreviousCarryover(FAMILY, ["2026-11-20"], TODAY);

    expect(carryover("2026-11-01")).toBeUndefined();
  });
});
