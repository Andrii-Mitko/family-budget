import type { PeriodRange } from "@/lib/period";
import { isoDate, objectIdSchema } from "@/lib/validations/budget";

type RawValue = string | string[] | undefined;

export type RawParams = Record<string, RawValue>;

export type StatisticsQuery = {
  from: string;
  to: string;
  groupIds: string[];
  categoryIds: string[];
  // Увесь розділ «Постійні витрати»
  includeFixed: boolean;
  // Окремі постійні статті
  fixedIds: string[];
};

export type IncomeQuery = {
  from: string;
  to: string;
  itemIds: string[];
};

const toArray = (value: RawValue): string[] => {
  if (value === undefined) {
    return [];
  }

  return Array.isArray(value) ? value : [value];
};

// Невалідні значення з URL просто відкидаються
const parseIds = (value: RawValue): string[] =>
  toArray(value).filter((id) => objectIdSchema.safeParse(id).success);

const parseDate = (value: RawValue, fallback: string): string => {
  const result = isoDate.safeParse(toArray(value)[0]);
  return result.success ? result.data : fallback;
};

function parseRange(
  rawFrom: RawValue,
  rawTo: RawValue,
  defaults: PeriodRange,
): Pick<IncomeQuery, "from" | "to"> {
  const from = parseDate(rawFrom, defaults.startDate);
  const to = parseDate(rawTo, defaults.endDate);

  // Якщо дати переплутані, міняємо місцями
  const [start, end] = from <= to ? [from, to] : [to, from];

  return { from: start, to: end };
}

// Параметри витрат: from, to, group, category, fixedAll, fixed
export function parseStatisticsQuery(
  params: RawParams,
  defaults: PeriodRange,
): StatisticsQuery {
  return {
    ...parseRange(params.from, params.to, defaults),
    groupIds: parseIds(params.group),
    categoryIds: parseIds(params.category),
    includeFixed: toArray(params.fixedAll)[0] === "1",
    fixedIds: parseIds(params.fixed),
  };
}

// Параметри доходів: ifrom, ito, income
export function parseIncomeQuery(
  params: RawParams,
  defaults: PeriodRange,
): IncomeQuery {
  return {
    ...parseRange(params.ifrom, params.ito, defaults),
    itemIds: parseIds(params.income),
  };
}
