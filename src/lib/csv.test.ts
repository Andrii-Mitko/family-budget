import { describe, expect, it } from "vitest";
import { toCsv } from "@/lib/csv";

const excel = { separator: ";", decimalComma: true };

describe("toCsv", () => {
  it("пише суми з комою і рядки через CRLF", () => {
    expect(
      toCsv(
        [
          ["Дата", "Сума"],
          ["2026-12-17", 1250.5],
        ],
        excel,
      ),
    ).toBe('"Дата";"Сума"\r\n"2026-12-17";1250,50');
  });

  it("з крапкою, якщо так налаштовано", () => {
    expect(toCsv([[10.1, 3]], { separator: ",", decimalComma: false })).toBe(
      "10.10,3.00",
    );
  });

  it("подвоює лапки всередині тексту", () => {
    expect(toCsv([['Кафе "Львів"']], excel)).toBe('"Кафе ""Львів"""');
  });

  it("не дає Excel виконати текст як формулу", () => {
    expect(toCsv([["=HYPERLINK(1)"]], excel)).toBe('"\'=HYPERLINK(1)"');
    expect(toCsv([["+380"]], excel)).toBe('"\'+380"');
    expect(toCsv([["-5"]], excel)).toBe('"\'-5"');
    expect(toCsv([["@SUM"]], excel)).toBe('"\'@SUM"');
    expect(toCsv([["\tx"]], excel)).toBe('"\'\tx"');
  });

  it("від'ємне число лишається числом", () => {
    expect(toCsv([[-200]], excel)).toBe("-200,00");
  });
});
