const MS_IN_DAY = 86_400_000;

export type BudgetInput = {
  totalIncome: number;
  totalFixed: number;
  startDate: string;
  endDate: string;
  today: string;
  expenses: { date: string; amount: number }[];
};

export type BudgetSummary = {
  remaining: number;
  totalDays: number;
  elapsedDays: number;
  dailyLimit: number;
  spentToDate: number;
  availableToday: number;
};

const toUtc = (iso: string): number => Date.parse(`${iso}T00:00:00Z`);

// Кількість днів включно з обома межами
export const daysBetween = (from: string, to: string): number =>
  Math.round((toUtc(to) - toUtc(from)) / MS_IN_DAY) + 1;

export function calculateBudget({
  totalIncome,
  totalFixed,
  startDate,
  endDate,
  today,
  expenses,
}: BudgetInput): BudgetSummary {
  const totalDays = daysBetween(startDate, endDate);
  const remaining = totalIncome - totalFixed;
  const dailyLimit = remaining / totalDays;

  // Сьогодні може бути поза періодом, тому обмежуємо 0..totalDays
  const elapsedDays = Math.min(
    Math.max(daysBetween(startDate, today), 0),
    totalDays,
  );

  // Порівняння ISO-рядків YYYY-MM-DD коректне лексикографічно
  const spentToDate = expenses
    .filter((item) => item.date >= startDate && item.date <= today)
    .reduce((sum, item) => sum + item.amount, 0);

  return {
    remaining,
    totalDays,
    elapsedDays,
    dailyLimit,
    spentToDate,
    availableToday: dailyLimit * elapsedDays - spentToDate,
  };
}
