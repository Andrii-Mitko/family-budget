import { beforeAll, describe, expect, it } from "vitest";
import { BudgetItem } from "@/models/BudgetItem";
import { Member } from "@/models/Member";
import {
  deleteBudgetItem,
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
