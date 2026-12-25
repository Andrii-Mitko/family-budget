import { getMonthRange } from "@/lib/period";

// Дата постійної статті: зберігається лише число, місяць і рік завжди поточні

export type BudgetSchedule = {
  // 1–31; null — дату вимкнено
  day: number | null;
  // Нагадування о 12:00: сповіщення в застосунку й лист власнику
  remindApp: boolean;
  remindEmail: boolean;
  // YYYY-MM, за який статтю позначено сплаченою (для доходу — отриманою)
  paidMonth: string | null;
};

export const getLastDay = (monthKey: string): number =>
  Number(getMonthRange(monthKey).endDate.slice(8));

// 31 число в коротшому місяці — його останній день
export const clampDay = (day: number, monthKey: string): number =>
  Math.min(day, getLastDay(monthKey));

// YYYY-MM-DD дати статті в місяці
export const getItemDate = (day: number, monthKey: string): string =>
  `${monthKey}-${String(clampDay(day, monthKey)).padStart(2, "0")}`;

// Позначка діє лише свій місяць, у новому стаття знову не сплачена
export const isPaid = (paidMonth: string | null, monthKey: string): boolean =>
  paidMonth === monthKey;
