import { describe, expect, it } from "vitest";
import { getNormColor } from "@/lib/norm-color";

const GREEN = "rgb(34, 197, 94)";
const RED = "rgb(239, 53, 53)";
const BURGUNDY = "rgb(157, 18, 57)";

describe("getNormColor, норма 5 000 ₴", () => {
  it.each([
    [0, GREEN],
    [600, GREEN],
    [1_200, "rgb(163, 217, 45)"],
    [3_000, "rgb(250, 204, 21)"],
    [4_250, "rgb(249, 115, 22)"],
    [5_000, RED],
    [5_001, BURGUNDY],
    [20_000, BURGUNDY],
  ])("витрачено %i ₴ — %s", (spent, color) => {
    expect(getNormColor(spent, 5_000)).toBe(color);
  });

  it("між точками колір змінюється плавно", () => {
    // Посередині між помаранчевим і червоним
    expect(getNormColor(4_625, 5_000)).toBe("rgb(244, 84, 38)");
  });

  it("копійки округлення ще не перевищення", () => {
    expect(getNormColor(6_667, 6_666.67)).toBe(RED);
  });

  it("нульова норма без витрат", () => {
    expect(getNormColor(0, 0)).toBe(GREEN);
  });
});
