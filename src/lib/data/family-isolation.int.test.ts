import { beforeAll, describe, expect, it } from "vitest";
import { getExportRows } from "@/lib/data/export";
import { getMonthExpensesData } from "@/lib/data/month-expenses";
import { getSettingsData } from "@/lib/data/settings";
import { toMonthKey } from "@/lib/period";
import {
  createFamily,
  getTestDates,
  insertExpense,
  type TestFamily,
} from "@/test/factories";

const dates = getTestDates();

let a: TestFamily;
let b: TestFamily;
let ownExpenseId: string;
let foreignExpenseId: string;

// Суми-мітки: за ними видно, чий запис потрапив у вибірку
const OWNER_A = 111;
const MEMBER_A = 222;
const OWNER_B = 333;

beforeAll(async () => {
  a = await createFamily("Сім'я А");
  b = await createFamily("Сім'я Б");

  ownExpenseId = await insertExpense(
    a.owner,
    a.categoryId,
    dates.today,
    OWNER_A,
  );
  await insertExpense(a.member, a.categoryId, dates.today, MEMBER_A);
  foreignExpenseId = await insertExpense(
    b.owner,
    b.categoryId,
    dates.today,
    OWNER_B,
  );
});

describe("Читання даних: лише своя сім'я", () => {
  it("витрати за місяць містять лише записи своєї сім'ї", async () => {
    const data = await getMonthExpensesData(a.owner, {
      locale: "uk-UA",
      uncategorizedLabel: "Без категорії",
      month: toMonthKey(dates.today),
    });
    const ids = data.days.flatMap((day) => day.expenses.map((item) => item.id));

    expect(ids).toContain(ownExpenseId);
    expect(ids).not.toContain(foreignExpenseId);
  });

  it("учасник експортує лише свої витрати", async () => {
    const amounts = (await getExportRows(a.member)).map((row) => row.amount);

    expect(amounts).toContain(MEMBER_A);
    expect(amounts).not.toContain(OWNER_A);
    expect(amounts).not.toContain(OWNER_B);
  });

  it("власник експортує витрати своєї сім'ї, але не чужої", async () => {
    const amounts = (await getExportRows(a.owner)).map((row) => row.amount);

    expect(amounts).toEqual(expect.arrayContaining([OWNER_A, MEMBER_A]));
    expect(amounts).not.toContain(OWNER_B);
  });

  it("учасник не отримує код запрошення й список учасників", async () => {
    const data = await getSettingsData(a.member);

    expect(data.inviteCode).toBeNull();
    expect(data.members).toEqual([]);
  });

  it("керуючий бачить лише учасників своєї сім'ї", async () => {
    const ids = (await getSettingsData(a.admin)).members.map(
      (member) => member.id,
    );

    expect(ids).toEqual(
      expect.arrayContaining([
        a.owner.memberId,
        a.admin.memberId,
        a.member.memberId,
      ]),
    );
    expect(ids).not.toContain(b.member.memberId);
  });
});
