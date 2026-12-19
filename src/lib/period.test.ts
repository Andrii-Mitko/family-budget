import { describe, expect, it } from "vitest";
import {
  getPeriodRange,
  getPreviousPeriod,
  parseMonthParam,
  shiftMonth,
} from "@/lib/period";

describe("getPeriodRange", () => {
  it("бере календарний місяць", () => {
    expect(getPeriodRange("2026-12-17")).toEqual({
      startDate: "2026-12-01",
      endDate: "2026-12-31",
    });
  });

  it("знає довжину лютого", () => {
    expect(getPeriodRange("2026-02-10").endDate).toBe("2026-02-28");
    expect(getPeriodRange("2028-02-10").endDate).toBe("2028-02-29");
  });

  it("працює в перший і останній день місяця", () => {
    expect(getPeriodRange("2026-04-01").endDate).toBe("2026-04-30");
    expect(getPeriodRange("2026-04-30").startDate).toBe("2026-04-01");
  });
});

describe("shiftMonth", () => {
  it("переходить через межу року в обидва боки", () => {
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2027-01", -1)).toBe("2026-12");
    expect(shiftMonth("2026-03", -14)).toBe("2025-01");
  });
});

describe("getPreviousPeriod", () => {
  it("у січні повертає грудень минулого року", () => {
    expect(getPreviousPeriod("2027-01-05")).toEqual({
      startDate: "2026-12-01",
      endDate: "2026-12-31",
    });
  });
});

describe("parseMonthParam", () => {
  const today = "2026-12-17";

  it("приймає коректний минулий місяць", () => {
    expect(parseMonthParam("2026-03", today)).toBe("2026-03");
  });

  it("на некоректне чи майбутнє значення повертає поточний місяць", () => {
    expect(parseMonthParam("2026-13", today)).toBe("2026-12");
    expect(parseMonthParam("2026-00", today)).toBe("2026-12");
    expect(parseMonthParam("2027-01", today)).toBe("2026-12");
    expect(parseMonthParam("abc", today)).toBe("2026-12");
    expect(parseMonthParam(["2026-03"], today)).toBe("2026-12");
    expect(parseMonthParam(undefined, today)).toBe("2026-12");
  });
});
