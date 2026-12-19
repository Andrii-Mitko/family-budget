import { describe, expect, it } from "vitest";
import { getChangePercent, getComparisonRange } from "@/lib/comparison";

describe("getComparisonRange", () => {
  it("поточний місяць порівнює з тими самими днями минулого", () => {
    expect(
      getComparisonRange("2026-12-01", "2026-12-31", "2026-12-17"),
    ).toEqual({ startDate: "2026-11-01", endDate: "2026-11-17" });
  });

  it("закритий місяць порівнює з усім попереднім місяцем", () => {
    expect(
      getComparisonRange("2026-11-01", "2026-11-30", "2026-12-17"),
    ).toEqual({ startDate: "2026-10-01", endDate: "2026-10-31" });
  });

  it("31 березня порівнює з кінцем лютого", () => {
    expect(
      getComparisonRange("2026-03-01", "2026-03-31", "2026-03-31"),
    ).toEqual({ startDate: "2026-02-01", endDate: "2026-02-28" });
    expect(
      getComparisonRange("2026-03-01", "2026-03-31", "2026-03-30"),
    ).toEqual({ startDate: "2026-02-01", endDate: "2026-02-28" });
  });

  it("квартал порівнює з попереднім кварталом до того самого числа", () => {
    expect(
      getComparisonRange("2026-10-01", "2026-12-31", "2026-12-17"),
    ).toEqual({ startDate: "2026-07-01", endDate: "2026-09-17" });
  });

  it("січень порівнює з груднем минулого року", () => {
    expect(
      getComparisonRange("2027-01-01", "2027-01-31", "2027-01-10"),
    ).toEqual({ startDate: "2026-12-01", endDate: "2026-12-10" });
  });

  it("довільні дати порівнює з такою самою кількістю днів перед ними", () => {
    expect(
      getComparisonRange("2026-12-10", "2026-12-19", "2026-12-25"),
    ).toEqual({ startDate: "2026-11-30", endDate: "2026-12-09" });
  });

  it("для періоду, що ще не почався, порівнювати нічого", () => {
    expect(
      getComparisonRange("2027-01-01", "2027-01-31", "2026-12-17"),
    ).toBeNull();
  });
});

describe("getChangePercent", () => {
  it("округлює до цілого в обидва боки", () => {
    expect(getChangePercent(112, 100)).toBe(12);
    expect(getChangePercent(80, 100)).toBe(-20);
    expect(getChangePercent(1_005, 1_000)).toBe(1);
  });

  it("якщо раніше було 0, відсотка немає", () => {
    expect(getChangePercent(500, 0)).toBeNull();
  });
});
