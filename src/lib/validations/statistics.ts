import type { PeriodRange } from "@/lib/period";
import { isoDate, objectIdSchema } from "@/lib/validations/budget";

export type RawParams = Record<string, string | string[] | undefined>;

export type StatisticsQuery = {
  from: string;
  to: string;
  groupIds: string[];
  categoryIds: string[];
};

const toArray = (value: string | string[] | undefined): string[] => {
  if (value === undefined) {
    return [];
  }

  return Array.isArray(value) ? value : [value];
};

// Невалідні значення з URL просто відкидаються
const parseIds = (value: string | string[] | undefined): string[] =>
  toArray(value).filter((id) => objectIdSchema.safeParse(id).success);

const parseDate = (
  value: string | string[] | undefined,
  fallback: string,
): string => {
  const result = isoDate.safeParse(toArray(value)[0]);
  return result.success ? result.data : fallback;
};

export function parseStatisticsQuery(
  params: RawParams,
  defaults: PeriodRange,
): StatisticsQuery {
  const from = parseDate(params.from, defaults.startDate);
  const to = parseDate(params.to, defaults.endDate);

  // Якщо дати переплутані, міняємо місцями
  const [start, end] = from <= to ? [from, to] : [to, from];

  return {
    from: start,
    to: end,
    groupIds: parseIds(params.group),
    categoryIds: parseIds(params.category),
  };
}
