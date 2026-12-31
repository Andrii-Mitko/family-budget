import { beforeAll, describe, expect, it } from "vitest";
import type { IncomeEntryInput } from "@/lib/validations/income";
import { IncomeEntry } from "@/models/IncomeEntry";
import { createIncome, deleteIncome, updateIncome } from "@/services/income";
import {
  createFamily,
  getTestDates,
  insertIncome,
  type TestFamily,
} from "@/test/factories";

const dates = getTestDates();

let a: TestFamily;
let b: TestFamily;

const input = (amount = 2000, date = dates.today): IncomeEntryInput => ({
  title: "Премія",
  amount,
  date,
  comment: undefined,
});

const findIncome = (id: string) => IncomeEntry.findById(id).lean();

beforeAll(async () => {
  a = await createFamily("Сім'я А");
  b = await createFamily("Сім'я Б");
  // Дочекатися унікальних індексів: Mongoose створює їх у фоні
  await IncomeEntry.init();
});

describe("Доходи: ізоляція сімей", () => {
  it("не змінює дохід іншої сім'ї", async () => {
    const id = await insertIncome(b.owner, dates.today, 1000);

    expect(await updateIncome(a.owner, id, input(5000))).toEqual({
      ok: false,
      code: "incomeNotFound",
    });
    expect((await findIncome(id))?.amount).toBe(1000);
  });

  it("не видаляє дохід іншої сім'ї", async () => {
    const id = await insertIncome(b.owner, dates.today);

    expect(await deleteIncome(a.owner, id)).toEqual({
      ok: false,
      code: "incomeNotFound",
    });
    expect(await findIncome(id)).not.toBeNull();
  });
});

describe("Доходи: вікно редагування й ролі", () => {
  it("учасник не змінює чужий дохід, керуючий — змінює", async () => {
    const id = await insertIncome(a.owner, dates.today, 1000);

    expect(await updateIncome(a.member, id, input(1500))).toEqual({
      ok: false,
      code: "notAuthor",
    });
    expect(await updateIncome(a.admin, id, input(1500))).toEqual({
      ok: true,
      id,
    });
    expect((await findIncome(id))?.amount).toBe(1500);
  });

  it("закритий місяць не змінює навіть власник", async () => {
    const id = await insertIncome(a.owner, dates.closed, 1000);

    expect(await updateIncome(a.owner, id, input(800, dates.closed))).toEqual({
      ok: false,
      code: "closed",
    });
    expect(await deleteIncome(a.owner, id)).toEqual({
      ok: false,
      code: "closed",
    });
  });
});

describe("Доходи: повтор того самого запиту", () => {
  it("скільки б разів не прийшов номер, запис один", async () => {
    const requestId = "test-income-request-01";
    const results = [
      await createIncome(a.member, input(), requestId),
      ...(await Promise.all(
        Array.from({ length: 5 }, () =>
          createIncome(a.member, input(), requestId),
        ),
      )),
    ];

    expect(results[0]).toMatchObject({ ok: true });
    expect(new Set(results.map((result) => JSON.stringify(result))).size).toBe(
      1,
    );
    expect(await IncomeEntry.countDocuments({ requestId })).toBe(1);
  });

  it("одночасні запити — теж один запис", async () => {
    for (let run = 0; run < 20; run += 1) {
      const requestId = `test-income-parallel-${run}`;
      await Promise.all(
        Array.from({ length: 5 }, () =>
          createIncome(a.member, input(), requestId),
        ),
      );

      expect(await IncomeEntry.countDocuments({ requestId })).toBe(1);
    }
  });

  it("без номера кожен запит — окремий дохід", async () => {
    const before = await IncomeEntry.countDocuments({ familyId: a.familyId });

    await createIncome(a.member, input());
    await createIncome(a.member, input());

    expect(await IncomeEntry.countDocuments({ familyId: a.familyId })).toBe(
      before + 2,
    );
  });
});
