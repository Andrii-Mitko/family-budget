import { afterEach, describe, expect, it, vi } from "vitest";
import { getTodayIso } from "@/lib/format";

afterEach(() => {
  vi.useRealTimers();
});

describe("getTodayIso", () => {
  it("рахує день за київським часом, а не за UTC", () => {
    vi.useFakeTimers();

    // 31 грудня 22:30 UTC — у Києві вже 1 січня
    vi.setSystemTime(new Date("2026-12-31T22:30:00Z"));
    expect(getTodayIso()).toBe("2027-01-01");

    // Влітку різниця 3 години: 21:30 UTC = 00:30 у Києві
    vi.setSystemTime(new Date("2026-07-31T21:30:00Z"));
    expect(getTodayIso()).toBe("2026-08-01");

    vi.setSystemTime(new Date("2026-12-17T10:00:00Z"));
    expect(getTodayIso()).toBe("2026-12-17");
  });
});
