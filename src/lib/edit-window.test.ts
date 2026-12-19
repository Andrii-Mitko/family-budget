import { describe, expect, it } from "vitest";
import {
  getEditDenial,
  getEditWindow,
  isPreviousPeriodDate,
} from "@/lib/edit-window";

const today = "2026-12-17";

const owner = { userId: "owner", role: "owner" as const };
const admin = { userId: "admin", role: "admin" as const };
const member = { userId: "member", role: "member" as const };

describe("getEditWindow", () => {
  it("ділить дати на поточний, попередній і закритий місяць", () => {
    expect(getEditWindow("2026-12-01", today)).toBe("current");
    expect(getEditWindow("2026-11-30", today)).toBe("previous");
    expect(getEditWindow("2026-11-01", today)).toBe("previous");
    expect(getEditWindow("2026-10-31", today)).toBe("closed");
  });

  it("у січні попередній місяць — грудень минулого року", () => {
    expect(getEditWindow("2026-12-15", "2027-01-03")).toBe("previous");
    expect(getEditWindow("2026-11-30", "2027-01-03")).toBe("closed");
  });

  it("isPreviousPeriodDate збігається з вікном", () => {
    expect(isPreviousPeriodDate("2026-11-15", today)).toBe(true);
    expect(isPreviousPeriodDate("2026-12-15", today)).toBe(false);
  });
});

describe("getEditDenial", () => {
  it("поточний місяць: новий запис може додати будь-хто", () => {
    expect(getEditDenial(member, "2026-12-10", today)).toBeNull();
  });

  it("поточний місяць: чужий запис змінює лише керуючий або глава", () => {
    expect(getEditDenial(member, "2026-12-10", today, "member")).toBeNull();
    expect(getEditDenial(member, "2026-12-10", today, "admin")).toBe(
      "notAuthor",
    );
    expect(getEditDenial(admin, "2026-12-10", today, "member")).toBeNull();
    expect(getEditDenial(owner, "2026-12-10", today, "member")).toBeNull();
  });

  it("попередній місяць: лише глава сім'ї, навіть для власних записів", () => {
    expect(getEditDenial(owner, "2026-11-10", today, "member")).toBeNull();
    expect(getEditDenial(admin, "2026-11-10", today, "admin")).toBe(
      "ownerOnly",
    );
    expect(getEditDenial(member, "2026-11-10", today)).toBe("ownerOnly");
  });

  it("старіші місяці закриті для всіх", () => {
    expect(getEditDenial(owner, "2026-10-31", today)).toBe("closed");
  });
});
