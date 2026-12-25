import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { BudgetItem } from "@/models/BudgetItem";
import { Member } from "@/models/Member";
import {
  addBudgetItem,
  deleteBudgetItem,
  setBudgetItemPaid,
  setMemberRole,
  updateBudgetItem,
} from "@/services/settings";
import {
  createFamily,
  insertBudgetItem,
  type TestFamily,
} from "@/test/factories";

let a: TestFamily;
let b: TestFamily;

const notFound = { ok: false, code: "notFound" };

beforeAll(async () => {
  a = await createFamily("Сім'я А");
  b = await createFamily("Сім'я Б");
});

describe("Постійні статті: ізоляція сімей", () => {
  it("не змінює й не видаляє статтю іншої сім'ї", async () => {
    const id = await insertBudgetItem(b.owner, 500);

    expect(
      await updateBudgetItem(a.owner, id, { title: "Чуже", amount: 1 }),
    ).toEqual(notFound);
    expect(await deleteBudgetItem(a.owner, id)).toEqual(notFound);

    const item = await BudgetItem.findById(id).lean();
    expect(item?.title).toBe("Оренда");
    expect(item?.amount).toBe(500);
  });
});

describe("Постійні статті: дата, нагадування й «Сплачено»", () => {
  const item = { title: "Оренда", amount: 500 };
  const find = (id: string) => BudgetItem.findById(id).lean();

  afterEach(() => {
    vi.useRealTimers();
  });

  const setToday = (iso: string) => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(`${iso}T10:00:00Z`));
  };

  it("зберігає дату й нагадування, а без дати прибирає їх", async () => {
    const { owner } = await createFamily("Сім'я Г");
    const created = await addBudgetItem(owner, "fixed", {
      ...item,
      day: 10,
      remindApp: true,
      remindEmail: true,
      locale: "en",
    });

    if (!created.ok) {
      throw new Error("Статтю не створено");
    }

    expect(await find(created.id)).toMatchObject({
      day: 10,
      remindApp: true,
      remindEmail: true,
      remindLocale: "en",
    });

    await updateBudgetItem(owner, created.id, { ...item, day: null });

    const cleared = await find(created.id);
    expect(cleared?.day).toBeUndefined();
    expect(cleared?.remindApp).toBeUndefined();
    expect(cleared?.remindEmail).toBeUndefined();
  });

  it("старий застосунок без поля дати не стирає її", async () => {
    const { owner } = await createFamily("Сім'я Ґ");
    const id = await insertBudgetItem(owner, 500);
    await updateBudgetItem(owner, id, { ...item, day: 7, remindApp: true });

    await updateBudgetItem(owner, id, { title: "Квартплата", amount: 700 });

    expect(await find(id)).toMatchObject({
      title: "Квартплата",
      amount: 700,
      day: 7,
      remindApp: true,
    });
  });

  it("31 число не губиться, якщо змінити суму в лютому", async () => {
    const { owner } = await createFamily("Сім'я Д");
    const id = await insertBudgetItem(owner, 500);
    await BudgetItem.updateOne({ _id: id }, { day: 31 });

    setToday("2027-02-10");
    // Форма в лютому показує 28 число
    await updateBudgetItem(owner, id, { ...item, amount: 600, day: 28 });
    expect((await find(id))?.day).toBe(31);

    await updateBudgetItem(owner, id, { ...item, day: 27 });
    expect((await find(id))?.day).toBe(27);
  });

  it("позначає сплаченою за поточний місяць і знімає позначку", async () => {
    const { owner } = await createFamily("Сім'я Е");
    const id = await insertBudgetItem(owner);

    setToday("2027-01-10");
    expect(await setBudgetItemPaid(owner, id, true)).toEqual({ ok: true, id });
    expect((await find(id))?.paidMonth).toBe("2027-01");

    await setBudgetItemPaid(owner, id, false);
    expect((await find(id))?.paidMonth).toBeUndefined();
  });

  it("не позначає статтю іншої сім'ї", async () => {
    const id = await insertBudgetItem(b.owner);

    expect(await setBudgetItemPaid(a.owner, id, true)).toEqual(notFound);
    expect((await find(id))?.paidMonth).toBeUndefined();
  });
});

describe("Ролі учасників", () => {
  it("не змінює роль учасника іншої сім'ї", async () => {
    expect(await setMemberRole(a.owner, b.member.memberId, "admin")).toEqual(
      notFound,
    );
    expect((await Member.findById(b.member.memberId).lean())?.role).toBe(
      "member",
    );
  });

  it("не знімає права з власника", async () => {
    expect(await setMemberRole(a.owner, a.owner.memberId, "member")).toEqual(
      notFound,
    );
    expect((await Member.findById(a.owner.memberId).lean())?.role).toBe(
      "owner",
    );
  });

  it("видає права керуючого учаснику своєї сім'ї", async () => {
    const family = await createFamily("Сім'я В");

    expect(
      await setMemberRole(family.owner, family.member.memberId, "admin"),
    ).toEqual({ ok: true, id: family.member.memberId });
    expect((await Member.findById(family.member.memberId).lean())?.role).toBe(
      "admin",
    );
  });
});
