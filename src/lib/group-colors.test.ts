import { describe, expect, it } from "vitest";
import {
  OTHER_COLOR,
  getGroupColor,
  getSectionColors,
} from "@/lib/group-colors";

describe("getSectionColors", () => {
  it("кожен розділ має свій колір за місцем у списку", () => {
    const colors = getSectionColors([{ id: "a" }, { id: "b" }, { id: "c" }]);

    expect(colors.a).toBe(getGroupColor(0));
    expect(colors.b).toBe(getGroupColor(1));
    expect(colors.c).toBe(getGroupColor(2));
  });

  it("приховані розділи не зсувають кольори видимих", () => {
    const colors = getSectionColors([
      { id: "a", isHidden: true },
      { id: "b", isHidden: false },
      { id: "c", isHidden: false },
    ]);

    expect(colors.b).toBe(getGroupColor(0));
    expect(colors.c).toBe(getGroupColor(1));
    expect(colors.a).toBe(getGroupColor(2));
  });

  it("після восьмого розділу кольори йдуть по колу, без сірого", () => {
    const groups = Array.from({ length: 10 }, (_, index) => ({
      id: `g${index}`,
    }));
    const colors = getSectionColors(groups);

    expect(colors.g8).toBe(getGroupColor(0));
    expect(colors.g9).toBe(getGroupColor(1));
    expect(Object.values(colors)).not.toContain(OTHER_COLOR);
  });
});

describe("getGroupColor", () => {
  it("рядки після восьмого — сірим", () => {
    expect(getGroupColor(8)).toBe(OTHER_COLOR);
  });
});
