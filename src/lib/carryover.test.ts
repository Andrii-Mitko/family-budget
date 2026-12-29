import { describe, expect, it } from "vitest";
import { getCarryoverTitle } from "@/lib/carryover";

describe("getCarryoverTitle", () => {
  it("залишок — місяць у родовому відмінку", () => {
    expect(getCarryoverTitle("2026-11-01", 5_000)).toBe(
      "Залишок з\u00a0листопада",
    );
    expect(getCarryoverTitle("2027-02-01", 5_000)).toBe(
      "Залишок з\u00a0лютого",
    );
  });

  it("перевитрата — місяць у знахідному", () => {
    expect(getCarryoverTitle("2026-11-01", -1)).toBe(
      "Перевитрата за\u00a0листопад",
    );
  });

  it("англійською", () => {
    expect(getCarryoverTitle("2026-11-01", 5_000, "en")).toBe(
      "Balance from\u00a0November",
    );
    expect(getCarryoverTitle("2026-11-01", -1, "en")).toBe(
      "Overspend in\u00a0November",
    );
  });
});
