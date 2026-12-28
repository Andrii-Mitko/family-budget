import { describe, expect, it } from "vitest";
import { getNewYear, isNewYearSeason } from "@/lib/new-year";

// Час за Києвом узимку
const second = (iso: string) => Math.floor(Date.parse(`${iso}+02:00`) / 1000);
const at = (iso: string) => getNewYear(second(iso));

describe("getNewYear", () => {
  it("рахує дні, години, хвилини й секунди за київським часом", () => {
    expect(at("2026-12-28T13:49:15")).toEqual({
      kind: "countdown",
      year: 2027,
      days: 3,
      hours: 10,
      minutes: 10,
      seconds: 45,
    });
  });

  it("відлік починається 5 грудня опівночі", () => {
    expect(at("2026-12-04T23:59:59")).toBeNull();
    expect(at("2026-12-05T00:00:00")).toEqual({
      kind: "countdown",
      year: 2027,
      days: 27,
      hours: 0,
      minutes: 0,
      seconds: 0,
    });
  });

  it("остання секунда 31 грудня, далі привітання", () => {
    expect(at("2026-12-31T23:59:59")).toMatchObject({
      kind: "countdown",
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 1,
    });
    expect(at("2027-01-01T00:00:00")).toEqual({ kind: "greeting", year: 2027 });
  });

  it("після 7 січня зникає", () => {
    expect(at("2027-01-07T23:59:59")).toEqual({ kind: "greeting", year: 2027 });
    expect(at("2027-01-08T00:00:00")).toBeNull();
  });
});

describe("isNewYearSeason", () => {
  it.each([
    ["2026-12-01T12:00:00", false],
    ["2026-12-04T23:59:59", false],
    ["2026-12-05T00:00:00", true],
    ["2026-12-31T23:59:59", true],
    ["2027-01-01T00:00:00", true],
    ["2027-01-07T23:59:59", true],
    ["2027-01-08T00:00:00", false],
    ["2027-06-15T12:00:00", false],
    // Наступного року вмикається знову
    ["2027-12-05T00:00:00", true],
    ["2028-01-08T00:00:00", false],
  ])("%s → %s", (iso, expected) => {
    expect(isNewYearSeason(second(iso))).toBe(expected);
  });
});
