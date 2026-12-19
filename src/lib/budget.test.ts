import { describe, expect, it } from "vitest";
import { averagePerMonth, calculateBudget, daysBetween } from "@/lib/budget";

const december = { startDate: "2026-12-01", endDate: "2026-12-31" };

describe("daysBetween", () => {
  it("рахує обидві межі", () => {
    expect(daysBetween("2026-12-01", "2026-12-01")).toBe(1);
    expect(daysBetween("2026-12-01", "2026-12-31")).toBe(31);
  });

  it("враховує високосний лютий", () => {
    expect(daysBetween("2028-02-01", "2028-02-29")).toBe(29);
    expect(daysBetween("2026-02-01", "2026-02-28")).toBe(28);
  });

  it("не зсувається на переході на літній час", () => {
    expect(daysBetween("2027-03-27", "2027-03-29")).toBe(3);
    expect(daysBetween("2026-10-24", "2026-10-26")).toBe(3);
  });
});

describe("calculateBudget", () => {
  it("ділить залишок порівну на дні, що лишились, разом із сьогодні", () => {
    const result = calculateBudget({
      totalIncome: 40_000,
      totalFixed: 15_000,
      ...december,
      today: "2026-12-17",
      expenses: [
        { date: "2026-12-02", amount: 3_000 },
        { date: "2026-12-17", amount: 1_000 },
      ],
    });

    expect(result.spent).toBe(4_000);
    expect(result.remaining).toBe(21_000);
    expect(result.daysLeft).toBe(15);
    expect(result.dailyLimit).toBe(1_400);
  });

  it("не рахує витрати поза періодом", () => {
    const result = calculateBudget({
      totalIncome: 10_000,
      totalFixed: 0,
      ...december,
      today: "2026-12-10",
      expenses: [
        { date: "2026-11-30", amount: 500 },
        { date: "2026-12-01", amount: 100 },
        { date: "2027-01-01", amount: 700 },
      ],
    });

    expect(result.spent).toBe(100);
  });

  it("при перевитраті ліміт дорівнює всьому мінусу, без ділення на дні", () => {
    const result = calculateBudget({
      totalIncome: 20_000,
      totalFixed: 15_000,
      ...december,
      today: "2026-12-20",
      expenses: [{ date: "2026-12-05", amount: 8_000 }],
    });

    expect(result.remaining).toBe(-3_000);
    expect(result.dailyLimit).toBe(-3_000);
  });

  it("в останній день і після кінця періоду ділить на один день", () => {
    const base = {
      totalIncome: 1_000,
      totalFixed: 0,
      ...december,
      expenses: [],
    };

    expect(calculateBudget({ ...base, today: "2026-12-31" }).daysLeft).toBe(1);
    expect(calculateBudget({ ...base, today: "2027-01-05" }).daysLeft).toBe(1);
    expect(calculateBudget({ ...base, today: "2026-12-31" }).dailyLimit).toBe(
      1_000,
    );
  });

  it("нульовий залишок не дає ліміту", () => {
    const result = calculateBudget({
      totalIncome: 5_000,
      totalFixed: 5_000,
      ...december,
      today: "2026-12-10",
      expenses: [],
    });

    expect(result.remaining).toBe(0);
    expect(result.dailyLimit).toBe(0);
  });
});

describe("averagePerMonth", () => {
  it("для періоду коротшого за місяць не рахує середнє", () => {
    expect(averagePerMonth(9_000, "2026-12-01", "2026-12-20")).toBeUndefined();
  });

  it("рахує місяць як 365,25 / 12 дня, тож звичайний рік — трохи менше 12 місяців", () => {
    const average = averagePerMonth(120_000, "2026-01-01", "2026-12-31");

    expect(Math.round(average ?? 0)).toBe(10_007);
  });
});
