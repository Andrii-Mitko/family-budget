import { describe, expect, it } from "vitest";
import {
  clampDay,
  getItemDate,
  getLastDay,
  isPaid,
} from "@/lib/budget-schedule";

describe("Дата постійної статті", () => {
  it("рахує останній день місяця, зокрема у високосний рік", () => {
    expect(getLastDay("2027-01")).toBe(31);
    expect(getLastDay("2027-02")).toBe(28);
    expect(getLastDay("2028-02")).toBe(29);
    expect(getLastDay("2027-04")).toBe(30);
  });

  it("31 число в коротшому місяці стає останнім днем", () => {
    expect(clampDay(31, "2027-02")).toBe(28);
    expect(clampDay(31, "2027-04")).toBe(30);
    expect(clampDay(10, "2027-02")).toBe(10);
  });

  it("складає дату з числа й місяця", () => {
    expect(getItemDate(5, "2027-01")).toBe("2027-01-05");
    expect(getItemDate(31, "2027-02")).toBe("2027-02-28");
  });

  it("позначка «Сплачено» діє лише свій місяць", () => {
    expect(isPaid("2026-12", "2026-12")).toBe(true);
    expect(isPaid("2026-12", "2027-01")).toBe(false);
    expect(isPaid(null, "2027-01")).toBe(false);
  });
});
