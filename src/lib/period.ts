const MS_IN_DAY = 86_400_000;

export type PeriodRange = { startDate: string; endDate: string };

const toIso = (date: Date): string => date.toISOString().slice(0, 10);

// Період, що містить today (YYYY-MM-DD), для дня початку 1–28
export function getPeriodRange(today: string, startDay: number): PeriodRange {
  const [year, month, day] = today.split("-").map(Number);

  // Якщо день початку ще не настав, період почався в попередньому місяці.
  // Date.UTC сам коректно переходить через межу року
  const startMonthIndex = day >= startDay ? month - 1 : month - 2;
  const start = new Date(Date.UTC(year, startMonthIndex, startDay));
  const nextStart = new Date(Date.UTC(year, startMonthIndex + 1, startDay));

  return {
    startDate: toIso(start),
    endDate: toIso(new Date(nextStart.getTime() - MS_IN_DAY)),
  };
}
