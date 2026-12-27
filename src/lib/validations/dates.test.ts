import { describe, expect, it } from "vitest";
import { parsePeriod } from "@/lib/statistics-view";
import { expenseSchema, isoDate } from "@/lib/validations/budget";
import { parseStatisticsQuery } from "@/lib/validations/statistics";

const MISSING_DATES = [
  "2026-02-29",
  "2026-02-30",
  "2026-04-31",
  "2026-11-99",
  "2026-12-00",
  "2026-13-01",
];

const december = { startDate: "2026-12-01", endDate: "2026-12-31" };

describe("isoDate", () => {
  it("приймає справжні дати, зокрема 29 лютого високосного року", () => {
    expect(isoDate.safeParse("2026-12-27").success).toBe(true);
    expect(isoDate.safeParse("2028-02-29").success).toBe(true);
  });

  it.each(MISSING_DATES)("відхиляє дату, якої не існує: %s", (date) => {
    expect(isoDate.safeParse(date).success).toBe(false);
  });

  it.each(["", "2026-1-5", "27.12.2026", "2026-12-27T10:00:00Z"])(
    "відхиляє інший формат: «%s»",
    (date) => {
      expect(isoDate.safeParse(date).success).toBe(false);
    },
  );
});

describe("expenseSchema", () => {
  it("повертає зрозумілу помилку для поля дати", () => {
    const result = expenseSchema.safeParse({
      categoryId: "a".repeat(24),
      amount: 100,
      date: "2026-02-30",
    });

    expect(result.error?.issues).toMatchObject([
      { path: ["date"], message: "validation.invalidDate" },
    ]);
  });
});

describe("Дати в адресі статистики", () => {
  it("неіснуючу дату замінює межею періоду", () => {
    expect(
      parseStatisticsQuery({ from: "2026-13-01", to: "2026-12-20" }, december),
    ).toMatchObject({ from: "2026-12-01", to: "2026-12-20" });
  });

  it("свій період із неіснуючою датою стає поточним місяцем", () => {
    expect(
      parsePeriod(
        { period: "custom", from: "2026-02-30", to: "2026-03-10" },
        "2026-12-27",
      ),
    ).toMatchObject({ kind: "months", endMonth: "2026-12" });
  });
});
