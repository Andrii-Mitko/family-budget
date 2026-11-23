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
import { closePastPeriods } from "@/lib/period-history";
import { BudgetItem } from "@/models/BudgetItem";
import { PeriodSnapshot } from "@/models/PeriodSnapshot";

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

export type BudgetSection = {
  total: number;
  items: StatRow[];
  months: StatRow[];
};

export type StatisticsData = {
  query: StatisticsQuery;
  total: number;
  count: number;
  months: StatRow[];
  groups: StatRow[];
  categories: StatRow[];
  filterOptions: FilterGroup[];
  // Постійні доходи й витрати з історії періодів
  income: BudgetSection;
  fixed: BudgetSection;
  // Доходи мінус витрати мінус постійні витрати
  balance: number;
};

type BudgetEntry = {
  type: "income" | "fixed";
  title: string;
  amount: number;
  // YYYY-MM
  month: string;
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

async function getBudgetEntries(
  id: Types.ObjectId,
  query: StatisticsQuery,
  startDay: number,
): Promise<BudgetEntry[]> {
  const currentFrom = getPeriodRange(getTodayIso(), startDay).startDate;
  const isCurrentIncluded =
    currentFrom >= query.from && currentFrom <= query.to;

  const snapshots = await PeriodSnapshot.find({
    familyId: id,
    from: { $gte: query.from, $lte: query.to },
  }).lean();

  // Поточний період ще не закрито, тому беремо актуальні статті
  const liveItems = isCurrentIncluded
    ? await BudgetItem.find({ familyId: id }).lean()
    : [];

  return [
    ...snapshots.flatMap((snapshot) =>
      snapshot.items.map((item) => ({
        type: item.type,
        title: item.title,
        amount: item.amount,
        month: snapshot.from.slice(0, 7),
      })),
    ),
    ...liveItems.map((item) => ({
      type: item.type,
      title: item.title,
      amount: item.amount,
      month: currentFrom.slice(0, 7),
    })),
  ];
}

function buildSection(
  entries: BudgetEntry[],
  monthKeys: string[],
): BudgetSection {
  const byTitle = new Map<string, number>();
  const byMonth = new Map<string, number>();

  for (const entry of entries) {
    byTitle.set(entry.title, (byTitle.get(entry.title) ?? 0) + entry.amount);
    byMonth.set(entry.month, (byMonth.get(entry.month) ?? 0) + entry.amount);
  }

  return {
    total: entries.reduce((sum, entry) => sum + entry.amount, 0),
    items: [...byTitle.entries()]
      .map(([title, amount]) => ({ id: title, label: title, amount }))
      .sort((first, second) => second.amount - first.amount),
    months: monthKeys.map((key) => ({
      id: key,
      label: formatMonth(key),
      amount: byMonth.get(key) ?? 0,
    })),
  };
}

export async function getStatistics(
  familyId: string,
  params: RawParams,
): Promise<StatisticsData> {
  await connectDB();

  // Закриваємо минулі періоди до читання статистики
  await closePastPeriods(familyId);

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

  const startDay = family?.periodStartDay ?? 1;
  const monthKeys = monthRows.map((row) => row.id);

  // Постійні статті не мають категорії, тому з фільтром їх не показуємо
  const entries = hasFilter ? [] : await getBudgetEntries(id, query, startDay);
  const income = buildSection(
    entries.filter((entry) => entry.type === "income"),
    monthKeys,
  );
  const fixed = buildSection(
    entries.filter((entry) => entry.type === "fixed"),
    monthKeys,
  );
  const spent = monthRows.reduce((sum, row) => sum + row.amount, 0);

  return {
    query,
    total: spent,
    count: (result?.months ?? []).reduce((sum, item) => sum + item.count, 0),
    months: monthRows,
    groups: groupRows,
    categories: categoryRows,
    income,
    fixed,
    balance: income.total - spent - fixed.total,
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
