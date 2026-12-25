import { beforeAll, describe, expect, it, vi } from "vitest";
import { Member } from "@/models/Member";
import { removeFamilyMember } from "@/services/account";
import { getPendingMembers, reviewMember } from "@/services/members";
import {
  createFamily,
  createMember,
  type TestFamily,
  type TestUser,
} from "@/test/factories";

// Пароль перевіряється вже після перевірок прав, тож справжній better-auth тут не потрібен
vi.mock("@/lib/auth", () => ({ auth: {} }));

let a: TestFamily;
let b: TestFamily;
let pendingA: TestUser;
let pendingB: TestUser;

const findMember = (id: string) => Member.findById(id).lean();

beforeAll(async () => {
  a = await createFamily("Сім'я А");
  b = await createFamily("Сім'я Б");
  pendingA = await createMember(a.familyId, {
    status: "pending",
    name: "Заявка А",
  });
  pendingB = await createMember(b.familyId, {
    status: "pending",
    name: "Заявка Б",
  });
});

describe("Заявки на вступ", () => {
  it("учасник не бачить заявок", async () => {
    expect(await getPendingMembers(a.member)).toEqual([]);
  });

  it("керуючий бачить лише заявки своєї сім'ї", async () => {
    const pending = await getPendingMembers(a.admin);
    const ids = pending.map((member) => member.id);

    expect(ids).toContain(pendingA.memberId);
    expect(ids).not.toContain(pendingB.memberId);
  });

  it("учасник не схвалює заявку", async () => {
    expect(await reviewMember(a.member, pendingA.memberId, "active")).toEqual({
      ok: false,
      code: "forbidden",
    });
    expect((await findMember(pendingA.memberId))?.status).toBe("pending");
  });

  it("керуючий не схвалює заявку в іншу сім'ю", async () => {
    expect(await reviewMember(a.admin, pendingB.memberId, "active")).toEqual({
      ok: false,
      code: "memberNotFound",
    });
    expect((await findMember(pendingB.memberId))?.status).toBe("pending");
  });

  it("керуючий схвалює заявку своєї сім'ї", async () => {
    const extra = await createMember(a.familyId, { status: "pending" });

    expect(await reviewMember(a.admin, extra.memberId, "active")).toEqual({
      ok: true,
      id: extra.memberId,
    });
    expect((await findMember(extra.memberId))?.status).toBe("active");
  });
});

describe("Видалення учасника", () => {
  it("не видаляє учасника іншої сім'ї", async () => {
    expect(
      await removeFamilyMember(a.owner, b.member.memberId, "password"),
    ).toEqual({ ok: false, code: "memberNotFound" });
    expect(await findMember(b.member.memberId)).not.toBeNull();
  });

  it("учасник нікого не видаляє", async () => {
    expect(
      await removeFamilyMember(a.member, a.admin.memberId, "password"),
    ).toEqual({ ok: false, code: "forbidden" });
  });

  it("керуючий не видаляє власника й іншого керуючого", async () => {
    const secondAdmin = await createMember(a.familyId, { role: "admin" });

    expect(
      await removeFamilyMember(a.admin, a.owner.memberId, "password"),
    ).toEqual({ ok: false, code: "forbidden" });
    expect(
      await removeFamilyMember(a.admin, secondAdmin.memberId, "password"),
    ).toEqual({ ok: false, code: "forbidden" });
    expect(await findMember(secondAdmin.memberId)).not.toBeNull();
  });

  it("власник не видаляє сам себе цією дією", async () => {
    expect(
      await removeFamilyMember(a.owner, a.owner.memberId, "password"),
    ).toEqual({ ok: false, code: "memberNotFound" });
  });
});
