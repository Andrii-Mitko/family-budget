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
  // Залишок до кінця періоду після всіх витрат
  remaining: number;
  // Скільки днів лишилось, включно із сьогодні
  daysLeft: number;
  // Скільки можна витрачати на день
  dailyLimit: number;
  spent: number;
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
  // Порівняння ISO-рядків YYYY-MM-DD коректне лексикографічно
  const spent = expenses
    .filter((item) => item.date >= startDate && item.date <= endDate)
    .reduce((sum, item) => sum + item.amount, 0);

  const remaining = totalIncome - totalFixed - spent;

  // Мінімум 1, щоб не ділити на нуль в останній день
  const daysLeft = Math.max(daysBetween(today, endDate), 1);

  return { remaining, daysLeft, dailyLimit: remaining / daysLeft, spent };
}
