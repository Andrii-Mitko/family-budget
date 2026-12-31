import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { ExpenseInput } from "@/lib/validations/budget";
import { Expense } from "@/models/Expense";
import {
  createExpense,
  deleteExpense,
  updateExpense,
} from "@/services/expenses";
import {
  createFamily,
  getTestDates,
  insertExpense,
  type TestFamily,
} from "@/test/factories";

const dates = getTestDates();

let a: TestFamily;
let b: TestFamily;

const input = (
  categoryId: string,
  date = dates.today,
  amount = 250,
): ExpenseInput => ({ categoryId, amount, date, comment: undefined });

const findExpense = (id: string) => Expense.findById(id).lean();

beforeAll(async () => {
  a = await createFamily("Сім'я А");
  b = await createFamily("Сім'я Б");
  // Дочекатися унікальних індексів: Mongoose створює їх у фоні
  await Expense.init();
});

describe("Витрати: ізоляція сімей", () => {
  it("не додає витрату в категорію іншої сім'ї", async () => {
    const before = await Expense.countDocuments({ categoryId: b.categoryId });

    const result = await createExpense(a.owner, input(b.categoryId));

    expect(result).toEqual({ ok: false, code: "categoryNotFound" });
    expect(await Expense.countDocuments({ categoryId: b.categoryId })).toBe(
      before,
    );
  });

  it("не змінює витрату іншої сім'ї", async () => {
    const id = await insertExpense(b.owner, b.categoryId, dates.today, 100);

    const result = await updateExpense(
      a.owner,
      id,
      input(a.categoryId, dates.today, 999),
    );

    expect(result).toEqual({ ok: false, code: "expenseNotFound" });

    const stored = await findExpense(id);
    expect(stored?.amount).toBe(100);
    expect(String(stored?.categoryId)).toBe(b.categoryId);
  });

  it("не видаляє витрату іншої сім'ї", async () => {
    const id = await insertExpense(b.owner, b.categoryId, dates.today);

    const result = await deleteExpense(a.owner, id);

    expect(result).toEqual({ ok: false, code: "expenseNotFound" });
    expect(await findExpense(id)).not.toBeNull();
  });

  it("не переносить свою витрату в категорію іншої сім'ї", async () => {
    const id = await insertExpense(a.owner, a.categoryId, dates.today);

    const result = await updateExpense(a.owner, id, input(b.categoryId));

    expect(result).toEqual({ ok: false, code: "categoryNotFound" });
    expect(String((await findExpense(id))?.categoryId)).toBe(a.categoryId);
  });
});

describe("Витрати: вікно редагування й ролі", () => {
  it("учасник додає й змінює свою витрату поточного місяця", async () => {
    const created = await createExpense(a.member, input(a.categoryId));

    expect(created.ok).toBe(true);

    if (!created.ok) {
      return;
    }

    const updated = await updateExpense(
      a.member,
      created.id,
      input(a.categoryId, dates.today, 300),
    );

    expect(updated).toEqual({ ok: true, id: created.id });
    expect((await findExpense(created.id))?.amount).toBe(300);
  });

  it("учасник не змінює й не видаляє чужу витрату поточного місяця", async () => {
    const id = await insertExpense(a.admin, a.categoryId, dates.today, 100);

    expect(await updateExpense(a.member, id, input(a.categoryId))).toEqual({
      ok: false,
      code: "notAuthor",
    });
    expect(await deleteExpense(a.member, id)).toEqual({
      ok: false,
      code: "notAuthor",
    });
    expect((await findExpense(id))?.amount).toBe(100);
  });

  it("керуючий змінює чужу витрату поточного місяця", async () => {
    const id = await insertExpense(a.member, a.categoryId, dates.today, 100);

    const result = await updateExpense(
      a.admin,
      id,
      input(a.categoryId, dates.today, 150),
    );

    expect(result).toEqual({ ok: true, id });
    expect((await findExpense(id))?.amount).toBe(150);
  });

  it("попередній місяць змінює лише власник", async () => {
    const id = await insertExpense(a.member, a.categoryId, dates.previous, 100);
    const change = input(a.categoryId, dates.previous, 120);

    expect(await updateExpense(a.member, id, change)).toEqual({
      ok: false,
      code: "ownerOnly",
    });
    expect(await updateExpense(a.admin, id, change)).toEqual({
      ok: false,
      code: "ownerOnly",
    });
    expect(await updateExpense(a.owner, id, change)).toEqual({ ok: true, id });
    expect((await findExpense(id))?.amount).toBe(120);
  });

  it("у попередній місяць додає витрату лише власник", async () => {
    expect(
      await createExpense(a.admin, input(a.categoryId, dates.previous)),
    ).toEqual({ ok: false, code: "ownerOnly" });

    const result = await createExpense(
      a.owner,
      input(a.categoryId, dates.previous),
    );

    expect(result.ok).toBe(true);
  });

  it("закритий місяць не змінює навіть власник", async () => {
    const id = await insertExpense(a.owner, a.categoryId, dates.closed, 100);

    expect(
      await updateExpense(a.owner, id, input(a.categoryId, dates.closed, 50)),
    ).toEqual({ ok: false, code: "closed" });
    expect(await deleteExpense(a.owner, id)).toEqual({
      ok: false,
      code: "closed",
    });
    expect((await findExpense(id))?.amount).toBe(100);
  });

  it("не переносить витрату поточного місяця в закритий", async () => {
    const id = await insertExpense(a.owner, a.categoryId, dates.today);

    const result = await updateExpense(
      a.owner,
      id,
      input(a.categoryId, dates.closed),
    );

    expect(result).toEqual({ ok: false, code: "closed" });
    expect((await findExpense(id))?.date).toBe(dates.today);
  });

  it("не додає витрату з майбутньою датою", async () => {
    const result = await createExpense(
      a.owner,
      input(a.categoryId, dates.tomorrow),
    );

    expect(result).toEqual({ ok: false, code: "futureDate" });
  });
});

describe("Витрати: повтор того самого запиту", () => {
  const requestId = (name: string): string => `test-request-${name}`;
  const count = (id: string): Promise<number> =>
    Expense.countDocuments({ requestId: id });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("два запити з одним номером — один запис", async () => {
    const id = requestId("repeat-01");
    const first = await createExpense(a.member, input(a.categoryId), id);
    const second = await createExpense(a.member, input(a.categoryId), id);

    expect(first).toMatchObject({ ok: true });
    expect(second).toEqual(first);
    expect(await count(id)).toBe(1);
  });

  it("одночасні запити — теж один запис", async () => {
    for (let run = 0; run < 20; run += 1) {
      const id = requestId(`parallel-${run}`);
      const results = await Promise.all(
        Array.from({ length: 5 }, () =>
          createExpense(a.member, input(a.categoryId), id),
        ),
      );

      expect(
        new Set(results.map((result) => JSON.stringify(result))).size,
      ).toBe(1);
      expect(await count(id)).toBe(1);
    }
  });

  it("різні номери й запити без номера — окремі записи", async () => {
    const before = await Expense.countDocuments({ familyId: a.familyId });

    await createExpense(a.member, input(a.categoryId), requestId("first-001"));
    await createExpense(a.member, input(a.categoryId), requestId("second-01"));
    await createExpense(a.member, input(a.categoryId));
    await createExpense(a.member, input(a.categoryId));

    expect(await Expense.countDocuments({ familyId: a.familyId })).toBe(
      before + 4,
    );
  });

  it("номер іншої сім'ї не заважає", async () => {
    const id = requestId("families-1");
    const own = await createExpense(a.owner, input(a.categoryId), id);
    const other = await createExpense(b.owner, input(b.categoryId), id);

    expect(other).toMatchObject({ ok: true });
    expect(other).not.toEqual(own);
    expect(await count(id)).toBe(2);
  });

  it("повтор після опівночі, коли місяць уже закрито для учасника", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-31T21:59:00Z"));
    const id = requestId("midnight-1");
    const data = input(a.categoryId, "2026-12-31");
    const first = await createExpense(a.member, data, id);

    vi.setSystemTime(new Date("2026-12-31T22:01:00Z"));

    expect(first).toMatchObject({ ok: true });
    expect(await createExpense(a.member, data, id)).toEqual(first);
    // Нову витрату за грудень учасник уже не додасть
    expect(await createExpense(a.member, data)).toMatchObject({ ok: false });
  });
});
