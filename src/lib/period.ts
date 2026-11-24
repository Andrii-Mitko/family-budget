export type PeriodRange = { startDate: string; endDate: string };

const pad = (value: number): string => String(value).padStart(2, "0");

// Період завжди календарний: з 1 числа до останнього дня місяця.
// Другий аргумент ігнорується, щоб не ламати наявні виклики
export function getPeriodRange(
  today: string,
  _legacyStartDay?: number,
): PeriodRange {
  const [year, month] = today.split("-").map(Number);
  // День 0 наступного місяця = останній день поточного
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();

  return {
    startDate: `${year}-${pad(month)}-01`,
    endDate: `${year}-${pad(month)}-${pad(lastDay)}`,
  };
}
