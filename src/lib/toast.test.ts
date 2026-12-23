import { afterEach, describe, expect, it, vi } from "vitest";
import { getToast, showToast, subscribeToast } from "@/lib/toast";

describe("showToast", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("показує повідомлення й прибирає його за 3 секунди", () => {
    vi.useFakeTimers();
    const listener = vi.fn();
    const unsubscribe = subscribeToast(listener);

    showToast("Додано");
    expect(getToast()).toBe("Додано");

    vi.advanceTimersByTime(2999);
    expect(getToast()).toBe("Додано");

    vi.advanceTimersByTime(1);
    expect(getToast()).toBeNull();
    expect(listener).toHaveBeenCalledTimes(2);

    unsubscribe();
  });

  it("нове повідомлення заміняє старе й рахує час заново", () => {
    vi.useFakeTimers();

    showToast("Додано");
    vi.advanceTimersByTime(2000);
    showToast("Збережено");
    vi.advanceTimersByTime(2000);

    expect(getToast()).toBe("Збережено");

    vi.advanceTimersByTime(1000);
    expect(getToast()).toBeNull();
  });
});
