import { Car, Folder, Wallet } from "lucide-react";
import { describe, expect, it } from "vitest";
import { GROUP_ICONS, getGroupIcon } from "@/lib/group-icons";

describe("getGroupIcon", () => {
  it("кожен емодзі з дозволених має свою лінійну іконку", () => {
    const icons = GROUP_ICONS.map((icon) => getGroupIcon(icon));

    expect(icons).not.toContain(Folder);
    expect(new Set(icons).size).toBe(GROUP_ICONS.length);
    expect(getGroupIcon("🚗")).toBe(Car);
    expect(getGroupIcon("💰")).toBe(Wallet);
  });

  it("без іконки або з невідомою показує теку", () => {
    expect(getGroupIcon(null)).toBe(Folder);
    expect(getGroupIcon("")).toBe(Folder);
    expect(getGroupIcon("🦄")).toBe(Folder);
  });
});
