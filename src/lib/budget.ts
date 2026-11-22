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
  totalDays: number;
  elapsedDays: number;
  // Бюджет періоду: доходи мінус постійні витрати
  periodBudget: number;
  // Постійний ліміт на день
  dailyLimit: number;
  spent: number;
  // Скільки можна витратити сьогодні (накопичувальний баланс)
  availableToday: number;
  // Залишок бюджету періоду після всіх витрат
  remaining: number;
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
  const periodBudget = totalIncome - totalFixed;

  const dailyLimit = periodBudget / totalDays;

  // Сьогодні може бути поза періодом, тому обмежуємо 0..totalDays
  const elapsedDays = Math.min(
    Math.max(daysBetween(startDate, today), 0),
    totalDays,
  );

  // Порівняння ISO-рядків YYYY-MM-DD коректне лексикографічно
  const spent = expenses
    .filter((item) => item.date >= startDate && item.date <= endDate)
    .reduce((sum, item) => sum + item.amount, 0);

  return {
    totalDays,
    elapsedDays,
    periodBudget,
    dailyLimit,
    spent,
    availableToday: dailyLimit * elapsedDays - spent,
    remaining: periodBudget - spent,
  };
}
