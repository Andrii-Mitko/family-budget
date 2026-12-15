import { isoDate } from "@/lib/validations/budget";
import type { RawParams } from "@/lib/validations/statistics";
import { getMonthRange, shiftMonth, toMonthKey } from "@/lib/period";

// Стан сторінки статистики живе в адресі, як фільтри в застосунку — у стані екрана.
// zone=income — вкладка доходів; period, end, from, to — період; решта — фільтри

export type StatisticsZone = "expenses" | "income";

export type PeriodLength = "month" | "quarter" | "halfYear" | "year";

export const PERIOD_LENGTHS: { id: PeriodLength; months: number }[] = [
  { id: "month", months: 1 },
  { id: "quarter", months: 3 },
  { id: "halfYear", months: 6 },
  { id: "year", months: 12 },
];

export type PeriodState =
  | { kind: "months"; length: PeriodLength; months: number; endMonth: string }
  | { kind: "custom"; from: string; to: string };

const MONTH_KEY = /^\d{4}-(0[1-9]|1[0-2])$/;

const first = (value: RawParams[string]): string | undefined =>
  Array.isArray(value) ? value[0] : value;

export const parseZone = (params: RawParams): StatisticsZone =>
  first(params.zone) === "income" ? "income" : "expenses";

// Некоректні значення з адреси замінюються поточним місяцем
export function parsePeriod(params: RawParams, today: string): PeriodState {
  const currentMonth = toMonthKey(today);

  if (first(params.period) === "custom") {
    const from = isoDate.safeParse(first(params.from));
    const to = isoDate.safeParse(first(params.to));

    if (from.success && to.success) {
      const [start, end] =
        from.data <= to.data ? [from.data, to.data] : [to.data, from.data];

      return { kind: "custom", from: start, to: end };
    }
  }

  const length =
    PERIOD_LENGTHS.find((item) => item.id === first(params.period)) ??
    PERIOD_LENGTHS[0];
  const end = first(params.end);
  const endMonth =
    end && MONTH_KEY.test(end) && end <= currentMonth ? end : currentMonth;

  return {
    kind: "months",
    length: length.id,
    months: length.months,
    endMonth,
  };
}

export function getPeriodRange(period: PeriodState): {
  from: string;
  to: string;
} {
  if (period.kind === "custom") {
    return { from: period.from, to: period.to };
  }

  return {
    from: getMonthRange(shiftMonth(period.endMonth, -(period.months - 1)))
      .startDate,
    to: getMonthRange(period.endMonth).endDate,
  };
}

// Параметри періоду для посилань і прихованих полів форм
export const periodParams = (period: PeriodState): [string, string][] =>
  period.kind === "custom"
    ? [
        ["period", "custom"],
        ["from", period.from],
        ["to", period.to],
      ]
    : [
        ["period", period.length],
        ["end", period.endMonth],
      ];

const capitalize = (text: string): string =>
  text.charAt(0).toUpperCase() + text.slice(1);

// "Грудень 2026", "Жовтень – грудень 2026", "Листопад 2025 – жовтень 2026"
export function formatMonthsLabel(
  endMonth: string,
  months: number,
  names: string[],
): string {
  const label = (month: string, withYear: boolean) => {
    const [year, index] = month.split("-").map(Number);
    return withYear ? `${names[index - 1]} ${year}` : names[index - 1];
  };
  const startMonth = shiftMonth(endMonth, -(months - 1));
  const end = label(endMonth, true);

  if (months === 1) {
    return capitalize(end);
  }

  const sameYear = startMonth.slice(0, 4) === endMonth.slice(0, 4);

  return capitalize(`${label(startMonth, !sameYear)} – ${end}`);
}

/* ---------- Адреси ---------- */

export type ParamList = [name: string, value: string][];

// Усі параметри з адреси списком пар (повторювані ключі зберігаються)
export const toParamList = (params: RawParams): ParamList =>
  Object.entries(params).flatMap(([name, value]): ParamList =>
    value === undefined
      ? []
      : (Array.isArray(value) ? value : [value]).map((item) => [name, item]),
  );

const PERIOD_KEYS = ["period", "end", "from", "to"];
export const EXPENSE_FILTER_KEYS = ["group", "category", "fixedAll", "fixed"];
export const INCOME_FILTER_KEYS = ["income"];

export const withoutKeys = (params: ParamList, keys: string[]): ParamList =>
  params.filter(([name]) => !keys.includes(name));

export const withoutPeriod = (params: ParamList): ParamList =>
  withoutKeys(params, PERIOD_KEYS);

// Прибрати одне значення, наприклад одну категорію з фільтра
export const withoutValue = (
  params: ParamList,
  name: string,
  value: string,
): ParamList =>
  params.filter(([key, item]) => !(key === name && item === value));

export const toHref = (params: ParamList): string => {
  const search = new URLSearchParams(params).toString();
  return search ? `/statistics?${search}` : "/statistics";
};
