const MINUTE_MS = 60_000;
const MINUTES_IN_HOUR = 60;
const MINUTES_IN_DAY = 24 * MINUTES_IN_HOUR;

// Узимку Київ живе за UTC+2. Рахуємо за Києвом, тож часовий пояс пристрою не впливає
const KYIV_WINTER_OFFSET_MS = 2 * MINUTES_IN_HOUR * MINUTE_MS;

// Привітання видно до 7 січня включно
const GREETING_LAST_DAY = 7;

export type NewYear =
  | {
      kind: "countdown";
      year: number;
      days: number;
      hours: number;
      minutes: number;
    }
  | { kind: "greeting"; year: number };

// Номер поточної хвилини: змінюється рівно раз на хвилину
export const getCurrentMinute = (): number =>
  Math.floor(Date.now() / MINUTE_MS);

// Увесь грудень — відлік, 1–7 січня — привітання, решту року нічого
export function getNewYear(minute: number): NewYear | null {
  const kyiv = new Date(minute * MINUTE_MS + KYIV_WINTER_OFFSET_MS);
  const year = kyiv.getUTCFullYear();
  const month = kyiv.getUTCMonth();

  if (month === 0 && kyiv.getUTCDate() <= GREETING_LAST_DAY) {
    return { kind: "greeting", year };
  }

  if (month !== 11) {
    return null;
  }

  const left = (Date.UTC(year + 1, 0, 1) - kyiv.getTime()) / MINUTE_MS;

  return {
    kind: "countdown",
    year: year + 1,
    days: Math.floor(left / MINUTES_IN_DAY),
    hours: Math.floor((left % MINUTES_IN_DAY) / MINUTES_IN_HOUR),
    minutes: left % MINUTES_IN_HOUR,
  };
}
