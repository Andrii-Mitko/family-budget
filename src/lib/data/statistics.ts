import { Types } from "mongoose";
import { defaultLocale, intlLocales, type Locale } from "@/i18n/config";
import { connectDB } from "@/lib/db";
import { formatCurrency, getTodayIso } from "@/lib/format";
import { getComparisonRange } from "@/lib/comparison";
import { getPeriodRange } from "@/lib/period";
import { closePastPeriods } from "@/lib/period-history";
import {
  parseIncomeQuery,
  parseStatisticsQuery,
  type IncomeQuery,
  type RawParams,
  type StatisticsQuery,
} from "@/lib/validations/statistics";
import { BudgetItem } from "@/models/BudgetItem";
import { Category } from "@/models/Category";
import { CategoryGroup } from "@/models/CategoryGroup";
import { Expense } from "@/models/Expense";
import { PeriodSnapshot } from "@/models/PeriodSnapshot";
import { incomeTitleId } from "@/lib/income-key";
import { IncomeEntry } from "@/models/IncomeEntry";

export type StatRow = {
  id: string;
  label: string;
  meta?: string;
  amount: number;
};

export type FilterGroup = {
  id: string;
  name: string;
  // Емодзі розділу, як у налаштуваннях
  icon: string | null;
  isHidden: boolean;
  categories: { id: string; name: string; isHidden: boolean }[];
};

export type ItemOption = { id: string; title: string };

// Попередній період для «+12 % до минулого»: ті самі фільтри, такий самий відрізок часу
export type PeriodComparison = {
  from: string;
  to: string;
  total: number;
  // Суми попереднього періоду за id рядка: розділ (витрати) чи стаття (доходи)
  rows: Record<string, number>;
};

export type ExpenseStatistics = {
  query: StatisticsQuery;
  total: number;
  count: number;
  months: StatRow[];
  groups: StatRow[];
  categories: StatRow[];
  groupOptions: FilterGroup[];
  fixedOptions: ItemOption[];
  // null — період ще не почався
  comparison: PeriodComparison | null;
};

export type IncomeStatistics = {
  query: IncomeQuery;
  total: number;
  count: number;
  months: StatRow[];
  items: StatRow[];
  options: ItemOption[];
  monthOptions: ItemOption[];
  comparison: PeriodComparison | null;
};

// Витрати без категорії — окремим рядком, як на сторінці статистики
export const UNCATEGORIZED_ROW_ID = "uncategorized";

type WithoutComparison<T> = Omit<T, "comparison">;

export type StatisticsData = {
  expenses: ExpenseStatistics;
  income: IncomeStatistics;
};

type AggregateResult = {
  days: { _id: string; total: number; count: number }[];
  categories: { _id: Types.ObjectId; total: number; count: number }[];
};

type BudgetEntry = {
  itemId: string;
  title: string;
  amount: number;
  // YYYY-MM початку періоду
  month: string;
};

type BudgetType = "income" | "fixed";

const MAX_MONTHS = 240;
const FIXED_GROUP_ID = "fixed";

// Підписи, які формує сервер; назви розділів і статей — дані сім'ї, їх не перекладаємо
type StatisticsLabels = {
  fixedGroup: string;
  uncategorized: string;
  noGroup: string;
  includesFixed: (amount: string) => string;
  formatMonth: (key: string) => string;
  formatCurrency: (value: number) => string;
};

function createLabels(locale: Locale): StatisticsLabels {
  const intlLocale = intlLocales[locale];
  const monthFormatter = new Intl.DateTimeFormat(intlLocale, {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  const formatMonth = (key: string): string =>
    monthFormatter.format(new Date(`${key}-01T00:00:00Z`)).replace(" р.", "");
  const money = (value: number): string => formatCurrency(value, intlLocale);

  return locale === "en"
    ? {
        fixedGroup: "Fixed expenses",
        uncategorized: "Uncategorized",
        noGroup: "No section",
        includesFixed: (amount) => `incl. fixed ${amount}`,
        formatMonth,
        formatCurrency: money,
      }
    : {
        fixedGroup: "Постійні витрати",
        uncategorized: "Без категорії",
        noGroup: "Без розділу",
        includesFixed: (amount) => `у т. ч. постійні ${amount}`,
        formatMonth,
        formatCurrency: money,
      };
}

const pad = (value: number): string => String(value).padStart(2, "0");

const byAmountDesc = (first: StatRow, second: StatRow): number =>
  second.amount - first.amount;

// Усі місяці між ключами YYYY-MM, щоб порожні місяці теж були в таблиці
function listMonths(from: string, to: string): string[] {
  const result: string[] = [];
  let [year, month] = from.slice(0, 7).split("-").map(Number);
  const [endYear, endMonth] = to.slice(0, 7).split("-").map(Number);

  while (
    (year < endYear || (year === endYear && month <= endMonth)) &&
    result.length < MAX_MONTHS
  ) {
    result.push(`${year}-${pad(month)}`);
    month += 1;

    if (month > 12) {
      month = 1;
      year += 1;
    }
  }

  return result;
}

// Місяць періоду: якщо день початку ще не настав, період почався минулого місяця.
// Так витрати й постійні статті потрапляють в один рядок
function periodMonth(date: string, startDay: number): string {
  const [year, month, day] = date.split("-").map(Number);

  if (day >= startDay) {
    return `${year}-${pad(month)}`;
  }

  const previous = new Date(Date.UTC(year, month - 2, 1));
  return `${previous.getUTCFullYear()}-${pad(previous.getUTCMonth() + 1)}`;
}

// Закриті періоди беремо зі знімків, поточний рахуємо з живих статей
async function getBudgetEntries(
  familyId: Types.ObjectId,
  type: BudgetType,
  range: { from: string; to: string },
): Promise<BudgetEntry[]> {
  const current = getPeriodRange(getTodayIso());
  const isCurrentIncluded =
    current.startDate <= range.to && current.endDate >= range.from;

  // Усі періоди, що перетинаються з діапазоном, навіть якщо він починається посеред місяця
  const snapshots = await PeriodSnapshot.find({
    familyId,
    from: { $lte: range.to },
    to: { $gte: range.from },
  })
    .sort({ from: 1 })
    .lean();

  const liveItems = isCurrentIncluded
    ? await BudgetItem.find({ familyId, type }).lean()
    : [];

  return [
    ...snapshots.flatMap((snapshot) =>
      snapshot.items
        .filter((item) => item.type === type)
        .map((item) => ({
          itemId: item.budgetItemId.toString(),
          title: item.title,
          amount: item.amount,
          month: snapshot.from.slice(0, 7),
        })),
    ),
    ...liveItems.map((item) => ({
      itemId: item._id.toString(),
      title: item.title,
      amount: item.amount,
      month: current.startDate.slice(0, 7),
    })),
  ];
}
// Усі статті для чекбоксів, разом із видаленими, що є в історії
async function getItemOptions(
  familyId: Types.ObjectId,
  type: BudgetType,
): Promise<ItemOption[]> {
  const [snapshots, liveItems] = await Promise.all([
    PeriodSnapshot.find({ familyId }).sort({ from: 1 }).select("items").lean(),
    BudgetItem.find({ familyId, type }).select("title").lean(),
  ]);

  const titles = new Map<string, string>();

  for (const snapshot of snapshots) {
    for (const item of snapshot.items) {
      if (item.type === type) {
        titles.set(item.budgetItemId.toString(), item.title);
      }
    }
  }

  // Актуальна назва живої статті перекриває стару зі знімка
  for (const item of liveItems) {
    titles.set(item._id.toString(), item.title);
  }

  return [...titles.entries()]
    .map(([id, title]) => ({ id, title }))
    .sort((first, second) => first.title.localeCompare(second.title, "uk"));
}

const toIncomeOptions = (titles: string[]): ItemOption[] => {
  const result = new Map<string, string>();

  for (const title of titles) {
    const id = incomeTitleId(title);

    if (!result.has(id)) {
      result.set(id, title);
    }
  }

  return [...result.entries()]
    .map(([id, title]) => ({ id, title }))
    .sort((first, second) => first.title.localeCompare(second.title, "uk"));
};

// Назва береться з останнього запису, бо статтю могли перейменувати
function totalsByItem(
  entries: BudgetEntry[],
): Map<string, { title: string; amount: number }> {
  const result = new Map<string, { title: string; amount: number }>();

  for (const entry of entries) {
    const current = result.get(entry.itemId);

    result.set(entry.itemId, {
      title: entry.title,
      amount: (current?.amount ?? 0) + entry.amount,
    });
  }

  return result;
}

function totalsByMonth(entries: BudgetEntry[]): Map<string, number> {
  const result = new Map<string, number>();

  for (const entry of entries) {
    result.set(entry.month, (result.get(entry.month) ?? 0) + entry.amount);
  }

  return result;
}

async function getExpenseStatistics(
  id: Types.ObjectId,
  query: StatisticsQuery,
  startDay: number,
  labels: StatisticsLabels,
): Promise<WithoutComparison<ExpenseStatistics>> {
  const [groups, categories, fixedOptions, fixedEntries] = await Promise.all([
    CategoryGroup.find({ familyId: id })
      .collation({ locale: "uk" })
      .sort({ name: 1 })
      .lean(),
    Category.find({ familyId: id })
      .collation({ locale: "uk" })
      .sort({ name: 1 })
      .lean(),
    getItemOptions(id, "fixed"),
    getBudgetEntries(id, "fixed", query),
  ]);

  const hasFilter =
    query.groupIds.length > 0 ||
    query.categoryIds.length > 0 ||
    query.includeFixed ||
    query.fixedIds.length > 0;

  // Категорії обираються лише з категорій цієї сім’ї, чужі id ігноруються
  const selectedIds = categories
    .filter(
      (category) =>
        query.categoryIds.includes(category._id.toString()) ||
        query.groupIds.includes(category.groupId.toString()),
    )
    .map((category) => category._id);

  const fixed = fixedEntries.filter(
    (entry) =>
      !hasFilter || query.includeFixed || query.fixedIds.includes(entry.itemId),
  );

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
        days: [
          {
            $group: {
              _id: "$date",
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
        ],
      },
    },
  ]);

  // Дні групуємо в місяці періоду
  const expenseByMonth = new Map<string, number>();
  let expenseCount = 0;

  for (const day of result?.days ?? []) {
    const key = periodMonth(day._id, startDay);

    expenseByMonth.set(key, (expenseByMonth.get(key) ?? 0) + day.total);
    expenseCount += day.count;
  }

  const fixedByMonth = totalsByMonth(fixed);

  const monthRows: StatRow[] = listMonths(
    periodMonth(query.from, startDay),
    periodMonth(query.to, startDay),
  ).map((key) => {
    const fixedAmount = fixedByMonth.get(key) ?? 0;

    return {
      id: key,
      label: labels.formatMonth(key),
      meta:
        fixedAmount > 0
          ? labels.includesFixed(labels.formatCurrency(fixedAmount))
          : undefined,
      amount: (expenseByMonth.get(key) ?? 0) + fixedAmount,
    };
  });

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
      label: info?.name ?? labels.uncategorized,
      meta: info ? groupNames.get(info.groupId) : undefined,
      amount: item.total,
    };
  });

  // Постійні статті — це категорії розділу «Постійні витрати»
  const fixedRows: StatRow[] = [...totalsByItem(fixed).entries()].map(
    ([itemId, item]) => ({
      id: `fixed-${itemId}`,
      label: item.title,
      meta: labels.fixedGroup,
      amount: item.amount,
    }),
  );

  const fixedTotal = fixed.reduce((sum, entry) => sum + entry.amount, 0);

  const groupRows: StatRow[] = [
    ...[...groupTotals.entries()].map(([groupId, amount]) => ({
      id: groupId,
      label: groupNames.get(groupId) ?? labels.noGroup,
      amount,
    })),
    ...(fixed.length > 0
      ? [{ id: FIXED_GROUP_ID, label: labels.fixedGroup, amount: fixedTotal }]
      : []),
  ].sort(byAmountDesc);

  return {
    query,
    total: monthRows.reduce((sum, row) => sum + row.amount, 0),
    count: expenseCount + fixed.length,
    months: monthRows,
    groups: groupRows,
    categories: [...categoryRows, ...fixedRows].sort(byAmountDesc),
    groupOptions: groups.map((group) => ({
      id: group._id.toString(),
      name: group.name,
      icon: group.icon ?? null,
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
    fixedOptions,
  };
}

// Перенос залишку — не нові гроші, інакше дохід за рік рахувався б двічі
const NOT_CARRYOVER = { carryoverFrom: { $exists: false } } as const;

async function getIncomeStatistics(
  id: Types.ObjectId,
  query: IncomeQuery,
  startDay: number,
  labels: StatisticsLabels,
): Promise<WithoutComparison<IncomeStatistics>> {
  const [options, allTitles, fixedEntries, monthDocs] = await Promise.all([
    getItemOptions(id, "income"),
    // Назви за весь час, щоб чекбокси не зникали при зміні періоду
    IncomeEntry.distinct("title", { familyId: id, ...NOT_CARRYOVER }),
    getBudgetEntries(id, "income", query),
    IncomeEntry.find({
      familyId: id,
      date: { $gte: query.from, $lte: query.to },
      ...NOT_CARRYOVER,
    })
      .select("title amount date")
      .lean(),
  ]);

  const monthEntries: BudgetEntry[] = monthDocs.map((doc) => ({
    itemId: incomeTitleId(doc.title),
    title: doc.title,
    amount: doc.amount,
    month: periodMonth(doc.date, startDay),
  }));

  const allEntries = [...fixedEntries, ...monthEntries];

  // Якщо нічого не обрано, враховуються всі статті
  const entries =
    query.itemIds.length > 0
      ? allEntries.filter((entry) => query.itemIds.includes(entry.itemId))
      : allEntries;

  const byMonth = totalsByMonth(entries);

  const months: StatRow[] = listMonths(
    periodMonth(query.from, startDay),
    periodMonth(query.to, startDay),
  ).map((key) => ({
    id: key,
    label: labels.formatMonth(key),
    amount: byMonth.get(key) ?? 0,
  }));

  const items: StatRow[] = [...totalsByItem(entries).entries()]
    .map(([itemId, item]) => ({
      id: itemId,
      label: item.title,
      amount: item.amount,
    }))
    .sort(byAmountDesc);

  return {
    query,
    total: entries.reduce((sum, entry) => sum + entry.amount, 0),
    count: entries.length,
    months,
    items,
    options,
    monthOptions: toIncomeOptions(allTitles),
  };
}

// locale — мова підписів, які формує сервер (місяці, «Постійні витрати»)
export async function getStatistics(
  familyId: string,
  params: RawParams,
  locale: Locale = defaultLocale,
): Promise<StatisticsData> {
  await connectDB();

  // Фіксуємо минулі періоди до читання історії
  await closePastPeriods(familyId);

  const id = new Types.ObjectId(familyId);

  // Період календарний, тому місяць завжди починається з 1 числа
  const startDay = 1;
  const defaults = getPeriodRange(getTodayIso());
  const labels = createLabels(locale);

  const today = getTodayIso();
  const expenseQuery = parseStatisticsQuery(params, defaults);
  const incomeQuery = parseIncomeQuery(params, defaults);
  const expenseRange = getComparisonRange(
    expenseQuery.from,
    expenseQuery.to,
    today,
  );
  const incomeRange = getComparisonRange(
    incomeQuery.from,
    incomeQuery.to,
    today,
  );

  const [expenses, income, previousExpenses, previousIncome] =
    await Promise.all([
      getExpenseStatistics(id, expenseQuery, startDay, labels),
      getIncomeStatistics(id, incomeQuery, startDay, labels),
      expenseRange
        ? getExpenseStatistics(
            id,
            {
              ...expenseQuery,
              from: expenseRange.startDate,
              to: expenseRange.endDate,
            },
            startDay,
            labels,
          )
        : null,
      incomeRange
        ? getIncomeStatistics(
            id,
            {
              ...incomeQuery,
              from: incomeRange.startDate,
              to: incomeRange.endDate,
            },
            startDay,
            labels,
          )
        : null,
    ]);

  const toAmounts = (rows: StatRow[]): Record<string, number> =>
    Object.fromEntries(rows.map((row) => [row.id, row.amount]));

  return {
    expenses: {
      ...expenses,
      comparison: previousExpenses && {
        from: previousExpenses.query.from,
        to: previousExpenses.query.to,
        total: previousExpenses.total,
        rows: {
          ...toAmounts(previousExpenses.groups),
          [UNCATEGORIZED_ROW_ID]: previousExpenses.categories
            .filter((row) => !row.meta)
            .reduce((sum, row) => sum + row.amount, 0),
        },
      },
    },
    income: {
      ...income,
      comparison: previousIncome && {
        from: previousIncome.query.from,
        to: previousIncome.query.to,
        total: previousIncome.total,
        rows: toAmounts(previousIncome.items),
      },
    },
  };
}
