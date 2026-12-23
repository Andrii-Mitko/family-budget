export type PeriodRange = { startDate: string; endDate: string };

const pad = (value: number): string => String(value).padStart(2, "0");

// YYYY-MM з коректним місяцем
const MONTH_KEY = /^\d{4}-(0[1-9]|1[0-2])$/;

// Період завжди календарний: з 1 числа до останнього дня місяця
export function getPeriodRange(today: string): PeriodRange {
  const [year, month] = today.split("-").map(Number);
  // День 0 наступного місяця = останній день поточного
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();

  return {
    startDate: `${year}-${pad(month)}-01`,
    endDate: `${year}-${pad(month)}-${pad(lastDay)}`,
  };
}

export const toMonthKey = (iso: string): string => iso.slice(0, 7);

// Зсув місяця YYYY-MM, зокрема через межу року
export function shiftMonth(monthKey: string, delta: number): string {
  const [year, month] = monthKey.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1 + delta, 1));

  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}`;
}

// Зсув дня YYYY-MM-DD на delta днів, зокрема через межу місяця й року
export function shiftDays(iso: string, delta: number): string {
  const [year, month, day] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + delta));

  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

export const getMonthRange = (monthKey: string): PeriodRange =>
  getPeriodRange(`${monthKey}-01`);

export const getPreviousPeriod = (today: string): PeriodRange =>
  getMonthRange(shiftMonth(toMonthKey(today), -1));

// Місяць з адреси (?m=2025-03); некоректний або майбутній — поточний
export function parseMonthParam(value: unknown, today: string): string {
  const current = toMonthKey(today);

  if (typeof value !== "string" || !MONTH_KEY.test(value) || value > current) {
    return current;
  }

  return value;
}
