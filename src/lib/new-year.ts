const SECOND_MS = 1000;
const SECONDS_IN_MINUTE = 60;
const SECONDS_IN_HOUR = 60 * SECONDS_IN_MINUTE;
const SECONDS_IN_DAY = 24 * SECONDS_IN_HOUR;

// Узимку Київ живе за UTC+2. Рахуємо за Києвом, тож часовий пояс пристрою не впливає
const KYIV_WINTER_OFFSET_MS = 2 * SECONDS_IN_HOUR * SECOND_MS;

// Щороку само: 5 грудня вмикаються сніг і відлік, 1 січня замість відліку
// з'являється привітання, після 7 січня зникає все
const FIRST_DAY_OF_DECEMBER = 5;
const LAST_DAY_OF_JANUARY = 7;

export type NewYear =
  | {
      kind: "countdown";
      year: number;
      days: number;
      hours: number;
      minutes: number;
      seconds: number;
    }
  | { kind: "greeting"; year: number };

// Номер поточної секунди
export const getCurrentSecond = (): number =>
  Math.floor(Date.now() / SECOND_MS);

// Що показати цієї миті; null — не сезон
export function getNewYear(second: number): NewYear | null {
  const kyiv = new Date(second * SECOND_MS + KYIV_WINTER_OFFSET_MS);
  const year = kyiv.getUTCFullYear();
  const month = kyiv.getUTCMonth();
  const day = kyiv.getUTCDate();

  if (month === 0 && day <= LAST_DAY_OF_JANUARY) {
    return { kind: "greeting", year };
  }

  if (month !== 11 || day < FIRST_DAY_OF_DECEMBER) {
    return null;
  }

  const left = (Date.UTC(year + 1, 0, 1) - kyiv.getTime()) / SECOND_MS;

  return {
    kind: "countdown",
    year: year + 1,
    days: Math.floor(left / SECONDS_IN_DAY),
    hours: Math.floor((left % SECONDS_IN_DAY) / SECONDS_IN_HOUR),
    minutes: Math.floor((left % SECONDS_IN_HOUR) / SECONDS_IN_MINUTE),
    seconds: left % SECONDS_IN_MINUTE,
  };
}

// Сніг іде весь сезон, з 5 грудня до 7 січня
export const isNewYearSeason = (second: number): boolean =>
  getNewYear(second) !== null;
