import { describe, expect, it } from "vitest";
import { getNewYear } from "@/lib/new-year";

const at = (iso: string) => getNewYear(Math.floor(Date.parse(iso) / 60_000));

describe("getNewYear", () => {
  it("рахує дні, години й хвилини за київським часом", () => {
    expect(at("2026-12-27T16:52:00+02:00")).toEqual({
      kind: "countdown",
      year: 2027,
      days: 4,
      hours: 7,
      minutes: 8,
    });
  });

  it("починається 1 грудня опівночі за Києвом", () => {
    expect(at("2026-11-30T23:59:00+02:00")).toBeNull();
    expect(at("2026-12-01T00:00:00+02:00")).toMatchObject({
      days: 31,
      hours: 0,
      minutes: 0,
    });
  });

  it("останню хвилину року показує як 1 хвилину, далі вітає", () => {
    expect(at("2026-12-31T23:59:59+02:00")).toMatchObject({
      days: 0,
      hours: 0,
      minutes: 1,
    });
    expect(at("2027-01-01T00:00:00+02:00")).toEqual({
      kind: "greeting",
      year: 2027,
    });
  });

  it("привітання зникає після 7 січня", () => {
    expect(at("2027-01-07T23:59:00+02:00")).toMatchObject({ kind: "greeting" });
    expect(at("2027-01-08T00:00:00+02:00")).toBeNull();
  });

  it("решту року нічого не показує", () => {
    expect(at("2027-06-15T12:00:00+03:00")).toBeNull();
  });
});
