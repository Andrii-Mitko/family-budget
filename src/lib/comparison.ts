import { daysBetween } from "@/lib/budget";
import {
  getMonthRange,
  shiftMonth,
  toMonthKey,
  type PeriodRange,
} from "@/lib/period";

const pad = (value: number): string => String(value).padStart(2, "0");

const toUtc = (iso: string): Date => new Date(`${iso}T00:00:00Z`);

const toIso = (date: Date): string =>
  `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;

const addDays = (iso: string, days: number): string => {
  const date = toUtc(iso);
  date.setUTCDate(date.getUTCDate() + days);

  return toIso(date);
};

// Та сама дата на кілька місяців раніше; 31 березня → 28/29 лютого
function shiftDate(iso: string, months: number): string {
  const monthKey = shiftMonth(toMonthKey(iso), months);
  const lastDay = Number(getMonthRange(monthKey).endDate.slice(8));
  const day = Math.min(Number(iso.slice(8)), lastDay);

  return `${monthKey}-${pad(day)}`;
}

const countMonths = (from: string, to: string): number => {
  const [fromYear, fromMonth] = from.split("-").map(Number);
  const [toYear, toMonth] = to.split("-").map(Number);

  return (toYear - fromYear) * 12 + (toMonth - fromMonth) + 1;
};

// З чим порівнювати період. Поточний місяць ще не закінчився, тому
// 1–17 грудня порівнюємо з 1–17 листопада, а не з усім листопадом.
// Цілі місяці — з такою самою кількістю місяців перед ними,
// довільні дати — з тією самою кількістю днів одразу перед ними.
// null — період ще не почався, порівнювати нічого
export function getComparisonRange(
  from: string,
  to: string,
  today: string,
): PeriodRange | null {
  const end = to < today ? to : today;

  if (end < from) {
    return null;
  }

  const isWholeMonths =
    from.endsWith("-01") && to === getMonthRange(toMonthKey(to)).endDate;

  if (isWholeMonths) {
    const months = countMonths(from, to);
    const startDate = shiftDate(from, -months);
    // Минулий місяць цілком — до його останнього дня, поточний — до того самого числа
    const endDate =
      end === to
        ? getMonthRange(shiftMonth(toMonthKey(to), -months)).endDate
        : shiftDate(end, -months);

    return { startDate, endDate };
  }

  const days = daysBetween(from, end);

  return { startDate: addDays(from, -days), endDate: addDays(from, -1) };
}

// Зміна у відсотках, округлена до цілого; null — раніше було 0, відсоток не має сенсу
export const getChangePercent = (
  current: number,
  previous: number,
): number | null =>
  previous > 0 ? Math.round(((current - previous) / previous) * 100) : null;
