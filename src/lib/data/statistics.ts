import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { getTodayIso } from "@/lib/format";
import { getPeriodRange } from "@/lib/period";
import {
  parseStatisticsQuery,
  type RawParams,
  type StatisticsQuery,
} from "@/lib/validations/statistics";
import { Category } from "@/models/Category";
import { CategoryGroup } from "@/models/CategoryGroup";
import { Expense } from "@/models/Expense";
import { Family } from "@/models/Family";

export type StatRow = {
  id: string;
  label: string;
  meta?: string;
  amount: number;
};

export type FilterGroup = {
  id: string;
  name: string;
  isHidden: boolean;
  categories: { id: string; name: string; isHidden: boolean }[];
};

export type StatisticsData = {
  query: StatisticsQuery;
  total: number;
  count: number;
  months: StatRow[];
  groups: StatRow[];
  categories: StatRow[];
  filterOptions: FilterGroup[];
};

type AggregateResult = {
  months: { _id: string; total: number; count: number }[];
  categories: { _id: Types.ObjectId; total: number; count: number }[];
};

const MAX_MONTHS = 240;

const monthFormatter = new Intl.DateTimeFormat("uk-UA", {
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

// Усі місяці між датами у форматі YYYY-MM, щоб порожні місяці теж були в таблиці
function listMonths(from: string, to: string): string[] {
  const result: string[] = [];
  let [year, month] = from.slice(0, 7).split("-").map(Number);
  const [endYear, endMonth] = to.slice(0, 7).split("-").map(Number);

  while (
    (year < endYear || (year === endYear && month <= endMonth)) &&
    result.length < MAX_MONTHS
  ) {
    result.push(`${year}-${String(month).padStart(2, "0")}`);
    month += 1;

    if (month > 12) {
      month = 1;
      year += 1;
    }
  }

  return result;
}

const formatMonth = (key: string): string =>
  monthFormatter.format(new Date(`${key}-01T00:00:00Z`)).replace(" р.", "");

export async function getStatistics(
  familyId: string,
  params: RawParams,
): Promise<StatisticsData> {
  await connectDB();

  const id = new Types.ObjectId(familyId);

  const [family, groups, categories] = await Promise.all([
    Family.findById(id).select("periodStartDay").lean(),
    CategoryGroup.find({ familyId: id })
      .collation({ locale: "uk" })
      .sort({ name: 1 })
      .lean(),
    Category.find({ familyId: id })
      .collation({ locale: "uk" })
      .sort({ name: 1 })
      .lean(),
  ]);

  const query = parseStatisticsQuery(
    params,
    getPeriodRange(getTodayIso(), family?.periodStartDay ?? 1),
  );

  // Категорії обираються лише з категорій цієї сім’ї, чужі id ігноруються
  const hasFilter = query.groupIds.length > 0 || query.categoryIds.length > 0;
  const selectedIds = categories
    .filter(
      (category) =>
        query.categoryIds.includes(category._id.toString()) ||
        query.groupIds.includes(category.groupId.toString()),
    )
    .map((category) => category._id);

  const [result] = await Expense.aggregate<AggregateResult>([
    {
      $match: {
        familyId: id,
        date: { $gte: query.from, $lte: query.to },
        ...(hasFilter ? { categoryId: { $in: selectedIds } } : {}),
      },
    },
    {
      $facet: {
        months: [
          {
            $group: {
              _id: { $substrBytes: ["$date", 0, 7] },
              total: { $sum: "$amount" },
              count: { $sum: 1 },
            },
          },
        ],
        categories: [
          {
            $group: {
              _id: "$categoryId",
              total: { $sum: "$amount" },
              count: { $sum: 1 },
            },
          },
          { $sort: { total: -1 } },
        ],
      },
    },
  ]);

  const monthTotals = new Map(
    (result?.months ?? []).map((item) => [item._id, item.total]),
  );

  const groupNames = new Map(
    groups.map((group) => [group._id.toString(), group.name]),
  );
  const categoryInfo = new Map(
    categories.map((category) => [
      category._id.toString(),
      { name: category.name, groupId: category.groupId.toString() },
    ]),
  );

  const groupTotals = new Map<string, number>();

  const categoryRows: StatRow[] = (result?.categories ?? []).map((item) => {
    const key = item._id.toString();
    const info = categoryInfo.get(key);

    if (info) {
      groupTotals.set(
        info.groupId,
        (groupTotals.get(info.groupId) ?? 0) + item.total,
      );
    }

    return {
      id: key,
      label: info?.name ?? "Без категорії",
      meta: info ? groupNames.get(info.groupId) : undefined,
      amount: item.total,
    };
  });

  const groupRows: StatRow[] = [...groupTotals.entries()]
    .map(([groupId, amount]) => ({
      id: groupId,
      label: groupNames.get(groupId) ?? "Без розділу",
      amount,
    }))
    .sort((first, second) => second.amount - first.amount);

  const monthRows: StatRow[] = listMonths(query.from, query.to).map((key) => ({
    id: key,
    label: formatMonth(key),
    amount: monthTotals.get(key) ?? 0,
  }));

  return {
    query,
    total: monthRows.reduce((sum, row) => sum + row.amount, 0),
    count: (result?.months ?? []).reduce((sum, item) => sum + item.count, 0),
    months: monthRows,
    groups: groupRows,
    categories: categoryRows,
    filterOptions: groups.map((group) => ({
      id: group._id.toString(),
      name: group.name,
      isHidden: group.isHidden,
      categories: categories
        .filter(
          (category) => category.groupId.toString() === group._id.toString(),
        )
        .map((category) => ({
          id: category._id.toString(),
          name: category.name,
          isHidden: category.isHidden,
        })),
    })),
  };
}
