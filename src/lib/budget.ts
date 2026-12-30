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
  spent: number;
  spentToday: number;
  // Залишок на ранок, поділений порівну на дні, що лишились
  dailyNorm: number;
  // Скільки з денної норми ще не витрачено
  leftToday: number;
  // Норма на завтра, якщо сьогоднішню перевищено; інакше null
  tomorrowNorm: number | null;
  // Лише для старих версій застосунку: Х, поділений на дні, що лишились
  dailyLimit: number;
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
  const sumBetween = (from: string, to: string): number =>
    expenses
      .filter((item) => item.date >= from && item.date <= to)
      .reduce((sum, item) => sum + item.amount, 0);

  const spent = sumBetween(startDate, endDate);
  const spentToday = sumBetween(today, today);

  const remaining = totalIncome - totalFixed - spent;

  // Мінімум 1, щоб не ділити на нуль в останній день
  const daysLeft = Math.max(daysBetween(today, endDate), 1);

  // Сьогоднішні витрати норму не зменшують: вони віднімаються від неї
  const dailyNorm = Math.max(remaining + spentToday, 0) / daysLeft;
  const leftToday = Math.max(dailyNorm - spentToday, 0);

  // На екрані цілі гривні, тож копійки понад норму перевищенням не вважаємо
  const isOverNorm = Math.round(spentToday) > Math.round(dailyNorm);
  const tomorrowNorm =
    isOverNorm && remaining >= 0 && daysLeft > 1
      ? remaining / (daysLeft - 1)
      : null;

  return {
    remaining,
    daysLeft,
    spent,
    spentToday,
    dailyNorm,
    leftToday,
    tomorrowNorm,
    dailyLimit: remaining > 0 ? remaining / daysLeft : remaining,
  };
}
