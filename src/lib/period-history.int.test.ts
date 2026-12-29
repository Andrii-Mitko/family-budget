import { Types } from "mongoose";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getIncomeOverview } from "@/lib/data/income";
import { closePastPeriods, syncPreviousCarryover } from "@/lib/period-history";
import { BudgetItem } from "@/models/BudgetItem";
import { IncomeEntry } from "@/models/IncomeEntry";
import { PeriodSnapshot } from "@/models/PeriodSnapshot";
import { createExpense } from "@/services/expenses";
import { updatePreviousItem } from "@/services/settings";
import {
  createFamily,
  insertExpense,
  insertIncome,
  type TestFamily,
} from "@/test/factories";

const TODAY = "2026-12-17";

let family: TestFamily;

const familyId = (): Types.ObjectId => new Types.ObjectId(family.familyId);

const addItem = async (
  type: "income" | "fixed",
  title: string,
  amount: number,
  createdAt: string,
): Promise<void> => {
  await BudgetItem.create({
    familyId: familyId(),
    type,
    title,
    amount,
    createdBy: family.owner.userId,
    updatedBy: family.owner.userId,
    createdAt: new Date(`${createdAt}T09:00:00Z`),
  });
};

const addExpense = (date: string, amount: number): Promise<string> =>
  insertExpense(family.owner, family.categoryId, date, amount);

const addIncome = (date: string, amount: number): Promise<string> =>
  insertIncome(family.owner, date, amount);

const close = (): Promise<void> => closePastPeriods(family.familyId);

const findCarryover = (from: string) =>
  IncomeEntry.findOne({ familyId: familyId(), carryoverFrom: from }).lean();

const findSnapshots = () =>
  PeriodSnapshot.find({ familyId: familyId() }).sort({ from: 1 }).lean();

// Суми переносів за місяцями, з яких їх зроблено
const getCarryovers = async (): Promise<Record<string, number>> => {
  const entries = await IncomeEntry.find({
    familyId: familyId(),
    carryoverFrom: { $exists: true },
  })
    .sort({ carryoverFrom: 1 })
    .lean();

  return Object.fromEntries(
    entries.map((entry) => [entry.carryoverFrom, entry.amount]),
  );
};

// Зарплата 30 000 й оренда 10 000 з указаного місяця
const addBudget = async (createdAt: string): Promise<void> => {
  await addItem("income", "Зарплата", 30_000, createdAt);
  await addItem("fixed", "Оренда", 10_000, createdAt);
};

const sync = (date: string): Promise<void> =>
  syncPreviousCarryover(family.familyId, [date], TODAY);

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(`${TODAY}T10:00:00Z`));
  family = await createFamily();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("Закриття місяців", () => {
  beforeEach(() => addBudget("2026-10-05"));

  it("переносить залишок ланцюжком", async () => {
    await addExpense("2026-10-10", 5_000);
    await addExpense("2026-11-15", 25_000);

    await close();

    expect((await findSnapshots()).map(({ from, to }) => [from, to])).toEqual([
      ["2026-10-01", "2026-10-31"],
      ["2026-11-01", "2026-11-30"],
    ]);
    // Жовтень: 30 000 − 10 000 − 5 000
    expect(await findCarryover("2026-10-01")).toMatchObject({
      amount: 15_000,
      date: "2026-11-01",
      title: "Залишок з\u00a0жовтня",
    });
    // Листопад уже з переносом із жовтня: 30 000 + 15 000 − 10 000 − 25 000
    expect(await findCarryover("2026-11-01")).toMatchObject({
      amount: 10_000,
      date: "2026-12-01",
      title: "Залишок з\u00a0листопада",
    });
  });

  it("перевитрату переносить мінусом", async () => {
    await addExpense("2026-10-10", 20_000);
    await addExpense("2026-11-15", 25_000);

    await close();

    expect(await findCarryover("2026-11-01")).toMatchObject({
      amount: -5_000,
      title: "Перевитрата за\u00a0листопад",
    });
  });

  it("округлює перенос до копійок", async () => {
    // Без округлення тут вийшло б 0.2000000000007276
    await addExpense("2026-10-03", 19_999.7);
    await addExpense("2026-10-04", 0.1);

    await close();

    expect((await findCarryover("2026-10-01"))?.amount).toBe(0.2);
  });

  it("повторний виклик нічого не дублює й не переписує", async () => {
    await addExpense("2026-11-15", 25_000);
    await close();

    await addExpense("2026-11-20", 1_000);
    await close();

    expect(await findSnapshots()).toHaveLength(2);
    expect(await getCarryovers()).toEqual({
      "2026-10-01": 20_000,
      "2026-11-01": 15_000,
    });
  });

  it("не повертає перенос, який користувач видалив", async () => {
    await close();
    await IncomeEntry.deleteOne({
      familyId: familyId(),
      carryoverFrom: "2026-11-01",
    });

    await close();
    await sync("2026-11-20");

    expect(await findCarryover("2026-11-01")).toBeNull();
  });

  it("у знімок місяця беруть лише статті, що вже існували", async () => {
    await addItem("fixed", "Інтернет", 500, "2026-11-10");

    await close();

    expect(
      (await findSnapshots()).map(({ items }) =>
        items.map((item) => item.title).sort(),
      ),
    ).toEqual([
      ["Зарплата", "Оренда"],
      ["Зарплата", "Оренда", "Інтернет"].sort(),
    ]);
    // Листопад: 30 000 + 20 000 (з жовтня) − 10 000 − 500
    expect((await findCarryover("2026-11-01"))?.amount).toBe(39_500);
  });

  it("закриває місяць, навіть якщо всі статті вже видалено", async () => {
    await close();
    await BudgetItem.deleteMany({ familyId: familyId() });
    await addExpense("2026-12-20", 4_000);

    vi.setSystemTime(new Date("2027-01-02T10:00:00Z"));
    await close();

    // 40 000 перейшло з листопада
    expect((await findCarryover("2026-12-01"))?.amount).toBe(36_000);
  });

  it("помилка бази не ховається", async () => {
    vi.spyOn(IncomeEntry, "updateOne").mockImplementation(() => {
      throw new Error("connection lost");
    });

    await expect(close()).rejects.toThrow("connection lost");
  });
});

describe("Перерва понад місяць", () => {
  // Чотири незакриті місяці: щоразу 20 000 мінус витрати й плюс попередній залишок
  const fillBreak = async (): Promise<void> => {
    await addBudget("2026-08-05");
    await addExpense("2026-08-10", 1_000);
    await addExpense("2026-09-10", 2_000);
    await addExpense("2026-10-10", 3_000);
    await addExpense("2026-11-10", 4_000);
  };

  const EXPECTED = {
    "2026-08-01": 19_000,
    "2026-09-01": 37_000,
    "2026-10-01": 54_000,
    "2026-11-01": 70_000,
  };

  it("3 одночасні запити дають правильний перенос 50 разів поспіль", async () => {
    const wrong: Record<string, number>[] = [];

    for (let run = 0; run < 50; run += 1) {
      family = await createFamily(`Сім'я ${run}`);
      await fillBreak();
      await Promise.all([close(), close(), close()]);

      const carryovers = await getCarryovers();

      if (JSON.stringify(carryovers) !== JSON.stringify(EXPECTED)) {
        wrong.push(carryovers);
      }
    }

    expect(wrong).toEqual([]);
  });

  it("запити з різною затримкою, як у застосунку", async () => {
    for (let delay = 0; delay < 40; delay += 2) {
      family = await createFamily(`Затримка ${delay}`);
      await fillBreak();
      await Promise.all(
        [0, delay, delay * 2].map(async (pause) => {
          await new Promise((resolve) => setTimeout(resolve, pause));
          await close();
        }),
      );

      expect(await getCarryovers()).toEqual(EXPECTED);
    }
  });

  it("збій посередині скасовує все, наступний запит рахує правильно", async () => {
    await fillBreak();

    const save = IncomeEntry.updateOne.bind(IncomeEntry);
    let calls = 0;
    vi.spyOn(IncomeEntry, "updateOne").mockImplementation((...args) => {
      calls += 1;

      if (calls === 3) {
        throw new Error("function timeout");
      }

      return save(...args);
    });

    await expect(close()).rejects.toThrow("function timeout");
    expect(await findSnapshots()).toEqual([]);
    expect(await getCarryovers()).toEqual({});

    await close();
    expect(await getCarryovers()).toEqual(EXPECTED);
  });

  it("витрата заднім числом під час закриття не губиться", async () => {
    for (let run = 0; run < 20; run += 1) {
      family = await createFamily(`Витрата ${run}`);
      await fillBreak();
      await Promise.all([
        close(),
        createExpense(family.owner, {
          categoryId: family.categoryId,
          amount: 500,
          date: "2026-11-20",
          comment: undefined,
        }),
        close(),
      ]);

      expect((await findCarryover("2026-11-01"))?.amount).toBe(69_500);
    }
  });

  it("незавершене закриття зі старої версії доводиться до кінця", async () => {
    await fillBreak();
    // Знімок є, а перенос не зроблено
    await PeriodSnapshot.create({
      familyId: familyId(),
      from: "2026-08-01",
      to: "2026-08-31",
      items: (await BudgetItem.find({ familyId: familyId() }).lean()).map(
        ({ _id, type, title, amount }) => ({
          budgetItemId: _id,
          type,
          title,
          amount,
        }),
      ),
    });

    await close();

    expect(await getCarryovers()).toEqual(EXPECTED);
  });
});

describe("Сім'я без постійних статей", () => {
  it("залишок від разових доходів переходить", async () => {
    await addIncome("2026-11-05", 1_000);
    await addExpense("2026-11-10", 300);

    await close();

    expect(await findCarryover("2026-11-01")).toMatchObject({
      amount: 700,
      date: "2026-12-01",
    });
  });

  it("рахує з першого доходу, а не з першої статті", async () => {
    await addIncome("2026-10-05", 1_000);
    await addBudget("2026-11-05");

    await close();

    expect(await getCarryovers()).toEqual({
      "2026-10-01": 1_000,
      "2026-11-01": 21_000,
    });
  });

  it("самі витрати без доходів перевитрати не створюють", async () => {
    await addExpense("2026-11-10", 300);

    await close();

    expect(await findSnapshots()).toEqual([]);
    expect(await getCarryovers()).toEqual({});
  });

  it("порожня сім'я нічого не закриває", async () => {
    await close();

    expect(await findSnapshots()).toEqual([]);
  });
});

describe("Правки минулого місяця", () => {
  beforeEach(() => addBudget("2026-11-05"));

  it("перераховують перенос у поточний", async () => {
    await addExpense("2026-11-15", 10_000);
    await close();

    await addExpense("2026-11-20", 7_000);
    await sync("2026-11-20");
    expect(await findCarryover("2026-11-01")).toMatchObject({
      amount: 3_000,
      title: "Залишок з\u00a0листопада",
    });

    await addExpense("2026-11-21", 5_000);
    await sync("2026-11-21");
    expect(await findCarryover("2026-11-01")).toMatchObject({
      amount: -2_000,
      title: "Перевитрата за\u00a0листопад",
    });
  });

  it("працюють і після нульового залишку, а сам нуль не показується", async () => {
    await addExpense("2026-11-15", 20_000);
    await close();

    expect((await getIncomeOverview(family.owner)).entries).toEqual([]);

    const item = await BudgetItem.findOne({
      familyId: familyId(),
      type: "income",
    }).lean();
    await updatePreviousItem(family.owner, String(item?._id), {
      title: "Зарплата",
      amount: 31_000,
      day: null,
      remindApp: false,
      remindEmail: false,
    });

    expect((await getIncomeOverview(family.owner)).entries).toMatchObject([
      {
        title: "Залишок з\u00a0листопада",
        amount: 1_000,
        carryover: "surplus",
      },
    ]);
  });

  it("правки поточного місяця перенос не чіпають", async () => {
    await close();
    await addExpense("2026-11-20", 7_000);
    await sync("2026-12-10");

    expect((await findCarryover("2026-11-01"))?.amount).toBe(20_000);
  });

  it("до закриття місяця нічого не створюють", async () => {
    await sync("2026-11-20");

    expect(await getCarryovers()).toEqual({});
  });
});

describe("Перенос у списку доходів", () => {
  it("один рядок із назвою місяця, наступного місяця він інший", async () => {
    await addBudget("2026-11-05");

    const getTitles = async (locale: "uk" | "en" = "uk"): Promise<string[]> =>
      (await getIncomeOverview(family.owner, { locale })).entries.map(
        (entry) => entry.title,
      );

    expect(await getTitles()).toEqual(["Залишок з\u00a0листопада"]);
    expect(await getTitles("en")).toEqual(["Balance from\u00a0November"]);

    vi.setSystemTime(new Date("2027-01-01T10:00:00Z"));
    expect(await getTitles()).toEqual(["Залишок з\u00a0грудня"]);
  });
});
