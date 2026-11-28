import type {
  IncomeQuery,
  StatisticsQuery,
} from "@/lib/validations/statistics";

export type ParamList = [name: string, value: string][];

export const expenseParams = (query: StatisticsQuery): ParamList => [
  ["from", query.from],
  ["to", query.to],
  ...query.groupIds.map((id): [string, string] => ["group", id]),
  ...query.categoryIds.map((id): [string, string] => ["category", id]),
  ...(query.includeFixed ? [["fixedAll", "1"] as [string, string]] : []),
  ...query.fixedIds.map((id): [string, string] => ["fixed", id]),
];

export const incomeParams = (query: IncomeQuery): ParamList => [
  ["ifrom", query.from],
  ["ito", query.to],
  ...query.itemIds.map((id): [string, string] => ["income", id]),
];

export const toHref = (params: ParamList): string => {
  const search = new URLSearchParams(params).toString();
  return search ? `/statistics?${search}` : "/statistics";
};

export const countExpenseFilters = (query: StatisticsQuery): number =>
  query.groupIds.length +
  query.categoryIds.length +
  query.fixedIds.length +
  (query.includeFixed ? 1 : 0);

export const countIncomeFilters = (query: IncomeQuery): number =>
  query.itemIds.length;

// "2026-11-01" -> "01.11"
const shortDate = (iso: string): string =>
  `${iso.slice(8, 10)}.${iso.slice(5, 7)}`;

export const formatShortRange = (from: string, to: string): string =>
  `${shortDate(from)}–${shortDate(to)}`;
