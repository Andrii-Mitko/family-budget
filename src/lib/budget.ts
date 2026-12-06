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
  // Х: доходи мінус усі витрати, тобто скільки лишилось до кінця періоду
  remaining: number;
  // Скільки днів лишилось, включно із сьогодні
  daysLeft: number;
  // Х, поділений порівну на дні, що лишились; якщо Х ≤ 0, то весь Х без ділення
  dailyLimit: number;
  spent: number;
};

const toUtc = (iso: string): number => Date.parse(`${iso}T00:00:00Z`);

// Кількість днів включно з обома межами
export const daysBetween = (from: string, to: string): number =>
  Math.round((toUtc(to) - toUtc(from)) / MS_IN_DAY) + 1;

// Середня тривалість місяця в днях
const DAYS_IN_MONTH = 365.25 / 12;

export const monthsBetween = (from: string, to: string): number =>
  daysBetween(from, to) / DAYS_IN_MONTH;

// Для періоду коротшого за місяць середнє не рахуємо, воно було б оманливим
export const averagePerMonth = (
  total: number,
  from: string,
  to: string,
): number | undefined => {
  const months = monthsBetween(from, to);
  return months < 1 ? undefined : total / months;
};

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

  // Перевитрату не ділимо на дні: ліміт дорівнює всьому від'ємному балансу
  const dailyLimit = remaining > 0 ? remaining / daysLeft : remaining;

  return { remaining, daysLeft, dailyLimit, spent };
}
