import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import PageHeader from "@/components/layout/PageHeader/PageHeader";
import IncomeFilters from "@/components/statistics/IncomeFilters/IncomeFilters";
import StatisticsFilters from "@/components/statistics/StatisticsFilters/StatisticsFilters";
import Card from "@/components/ui/Card/Card";
import { defaultLocale, intlLocales, isLocale } from "@/i18n/config";
import { averagePerMonth } from "@/lib/budget";
import { getChangePercent } from "@/lib/comparison";
import {
  getStatistics,
  UNCATEGORIZED_ROW_ID,
  type ExpenseStatistics,
  type IncomeStatistics,
} from "@/lib/data/statistics";
import { formatCurrency, formatDate, getTodayIso } from "@/lib/format";
import { getGroupColor } from "@/lib/group-colors";
import { toMonthKey } from "@/lib/period";
import { requireUser } from "@/lib/session";
import {
  EXPENSE_FILTER_KEYS,
  getPeriodRange,
  INCOME_FILTER_KEYS,
  parsePeriod,
  parseZone,
  periodParams,
  toHref,
  toParamList,
  withoutKeys,
  withoutPeriod,
  withoutValue,
  type ParamList,
  type StatisticsZone,
} from "@/lib/statistics-view";
import type { RawParams } from "@/lib/validations/statistics";
import BreakdownList, {
  type BreakdownRow,
} from "./_components/BreakdownList/BreakdownList";
import FilterBar, { type FilterTag } from "./_components/FilterBar/FilterBar";
import MonthColumns from "./_components/MonthColumns/MonthColumns";
import PeriodPicker from "./_components/PeriodPicker/PeriodPicker";
import StatsSummary from "./_components/StatsSummary/StatsSummary";
import ZoneSwitch from "./_components/ZoneSwitch/ZoneSwitch";
import styles from "./page.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("statistics");

  return { title: `${t("title")} — Family Budget` };
}

type StatisticsPageProps = {
  searchParams: Promise<RawParams>;
};

const FIXED_GROUP_ID = "fixed";
const OTHER_COLOR = "#747ea6";

const toStringList = (value: unknown): string[] =>
  Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];

// Розділи з кольорами й категоріями всередині; витрати без категорії окремим рядком
function buildExpenseRows(
  expenses: ExpenseStatistics,
  fixedIcon: string,
  uncategorizedLabel: string,
): BreakdownRow[] {
  const icons = new Map(
    expenses.groupOptions.map((group) => [group.id, group.icon]),
  );

  const rows: BreakdownRow[] = expenses.groups.map((group, index) => {
    const icon =
      group.id === FIXED_GROUP_ID ? fixedIcon : (icons.get(group.id) ?? null);

    return {
      id: group.id,
      label: `${icon ? `${icon} ` : ""}${group.label}`,
      amount: group.amount,
      color: getGroupColor(index),
      children: expenses.categories.filter(
        (category) => category.meta === group.label,
      ),
    };
  });

  const uncategorizedTotal = expenses.categories
    .filter((category) => !category.meta)
    .reduce((sum, row) => sum + row.amount, 0);

  if (uncategorizedTotal > 0) {
    rows.push({
      id: UNCATEGORIZED_ROW_ID,
      label: uncategorizedLabel,
      amount: uncategorizedTotal,
      color: OTHER_COLOR,
    });
  }

  return rows;
}

const buildIncomeRows = (income: IncomeStatistics): BreakdownRow[] =>
  income.items.map((item, index) => ({
    id: item.id,
    label: item.label,
    amount: item.amount,
    color: getGroupColor(index),
  }));

// Вибране у фільтрі витрат плашками з назвами
function getExpenseTags(
  expenses: ExpenseStatistics,
  params: ParamList,
  fixedLabel: string,
): FilterTag[] {
  const { query, groupOptions, fixedOptions } = expenses;
  const categories = groupOptions.flatMap((group) => group.categories);

  return [
    ...query.groupIds.map((id) => ({
      key: `group-${id}`,
      label: groupOptions.find((group) => group.id === id)?.name ?? "—",
      href: toHref(withoutValue(params, "group", id)),
    })),
    ...query.categoryIds.map((id) => ({
      key: `category-${id}`,
      label: categories.find((category) => category.id === id)?.name ?? "—",
      href: toHref(withoutValue(params, "category", id)),
    })),
    ...(query.includeFixed
      ? [
          {
            key: "fixed-all",
            label: fixedLabel,
            href: toHref(withoutKeys(params, ["fixedAll"])),
          },
        ]
      : []),
    ...query.fixedIds.map((id) => ({
      key: `fixed-${id}`,
      label: fixedOptions.find((item) => item.id === id)?.title ?? "—",
      href: toHref(withoutValue(params, "fixed", id)),
    })),
  ];
}

// Статистика як у застосунку: вкладки, період, підсумок, фільтр, частки, місяці
export default async function StatisticsPage({
  searchParams,
}: StatisticsPageProps) {
  const [t, tf, tc, user, rawParams, appLocale] = await Promise.all([
    getTranslations("statistics"),
    getTranslations("statistics.filters"),
    getTranslations("common"),
    requireUser(),
    searchParams,
    getLocale(),
  ]);
  const locale = isLocale(appLocale) ? appLocale : defaultLocale;
  const intlLocale = intlLocales[locale];
  const money = (amount: number) => formatCurrency(amount, intlLocale);

  const today = getTodayIso();
  const zone = parseZone(rawParams);
  const period = parsePeriod(rawParams, today);
  const range = getPeriodRange(period);

  // Адреса без старих ifrom/ito: період у застосунку спільний для обох вкладок
  const params = withoutKeys(
    [...withoutPeriod(toParamList(rawParams)), ...periodParams(period)],
    ["ifrom", "ito"],
  );

  const { expenses, income } = await getStatistics(
    user.familyId,
    {
      ...rawParams,
      from: range.from,
      to: range.to,
      ifrom: range.from,
      ito: range.to,
    },
    locale,
  );

  const isExpenses = zone === "expenses";
  const stats = isExpenses ? expenses : income;
  const tone = isExpenses ? "expense" : "income";

  const zoneHref = (next: StatisticsZone) =>
    toHref([
      ...withoutKeys(params, ["zone"]),
      ...(next === "income" ? [["zone", "income"] as [string, string]] : []),
    ]);

  const tags = isExpenses
    ? getExpenseTags(expenses, params, tf("fixed"))
    : income.query.itemIds.map((id) => ({
        key: `income-${id}`,
        label:
          [...income.options, ...income.monthOptions].find(
            (option) => option.id === id,
          )?.title ?? "—",
        href: toHref(withoutValue(params, "income", id)),
      }));
  const { query: expenseQuery } = expenses;
  // Залишок має сенс лише для всіх витрат і всіх доходів
  const hasNoFilters =
    expenseQuery.groupIds.length === 0 &&
    expenseQuery.categoryIds.length === 0 &&
    expenseQuery.fixedIds.length === 0 &&
    !expenseQuery.includeFixed &&
    income.query.itemIds.length === 0;

  const average = averagePerMonth(stats.total, range.from, range.to);
  const balance = income.total - expenses.total;

  const { comparison } = stats;
  // Більше витрат — погано, більше доходів — добре
  const toneOf = (percent: number) =>
    percent === 0 ? "neutral" : percent > 0 === isExpenses ? "bad" : "good";
  const formatChange = (percent: number) =>
    percent === 0
      ? t("compare.same")
      : t(percent > 0 ? "compare.up" : "compare.down", {
          percent: Math.abs(percent),
        });

  const rows = (
    isExpenses
      ? buildExpenseRows(expenses, t("fixedIcon"), t("uncategorized"))
      : buildIncomeRows(income)
  ).map((row): BreakdownRow => {
    if (!comparison) {
      return row;
    }

    const percent = getChangePercent(row.amount, comparison.rows[row.id] ?? 0);

    // Раніше такого не було — «нове»; без змін — нічого не показуємо
    if (percent === null) {
      return {
        ...row,
        change: {
          text: t("compare.rowNew"),
          label: t("compare.rowNew"),
          tone: "neutral",
        },
      };
    }

    return percent === 0
      ? row
      : {
          ...row,
          change: {
            text: formatChange(percent),
            label: t("compare.rowLabel", { change: formatChange(percent) }),
            tone: toneOf(percent),
          },
        };
  });

  const totalChange = comparison
    ? getChangePercent(stats.total, comparison.total)
    : null;
  const comparisonRange = comparison
    ? new Intl.DateTimeFormat(intlLocale, {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      }).formatRange(
        new Date(`${comparison.from}T12:00:00Z`),
        new Date(`${comparison.to}T12:00:00Z`),
      )
    : "";

  const monthsShort = toStringList(t.raw("monthsShort"));
  const monthAverage =
    stats.months.length > 0
      ? stats.months.reduce((sum, row) => sum + row.amount, 0) /
        stats.months.length
      : 0;
  // Підпис під стовпчиком; з роком, якщо період охоплює кілька років
  const spansYears =
    stats.months.length > 0 &&
    stats.months[0].id.slice(0, 4) !== stats.months.at(-1)?.id.slice(0, 4);

  const filterForm = isExpenses ? (
    <StatisticsFilters
      query={expenses.query}
      groups={expenses.groupOptions}
      fixedOptions={expenses.fixedOptions}
      hiddenParams={withoutKeys(params, EXPENSE_FILTER_KEYS)}
      resetHref={toHref(withoutKeys(params, EXPENSE_FILTER_KEYS))}
    />
  ) : (
    <IncomeFilters
      query={income.query}
      options={income.options}
      monthOptions={income.monthOptions}
      hiddenParams={withoutKeys(params, INCOME_FILTER_KEYS)}
      resetHref={toHref(withoutKeys(params, INCOME_FILTER_KEYS))}
    />
  );

  return (
    <main className={styles.main}>
      <div className={`container ${styles.content}`}>
        <PageHeader
          title={t("title")}
          back={{ href: "/", label: tc("backHome") }}
        />

        {/* Від 1024px — вибір і підсумок ліворуч, графіки праворуч */}
        <div className={styles.columns}>
          <div className={styles.controls}>
            <ZoneSwitch
              zone={zone}
              items={[
                {
                  zone: "expenses",
                  label: t("zoneExpenses"),
                  href: zoneHref("expenses"),
                },
                {
                  zone: "income",
                  label: t("zoneIncome"),
                  href: zoneHref("income"),
                },
              ]}
            />

            <PeriodPicker
              period={period}
              currentMonth={toMonthKey(today)}
              baseParams={withoutPeriod(params)}
              labels={{
                periods: {
                  month: t("periods.month"),
                  quarter: t("periods.quarter"),
                  halfYear: t("periods.halfYear"),
                  year: t("periods.year"),
                  custom: t("periods.custom"),
                },
                previous: t("previousPeriod"),
                next: t("nextPeriod"),
                from: tf("from"),
                to: tf("to"),
                show: t("showPeriod"),
                monthNames: toStringList(t.raw("monthNames")),
              }}
            />

            <StatsSummary
              tone={tone}
              label={`${isExpenses ? t("spent") : t("received")}${
                tags.length > 0 ? ` (${t("filtered")})` : ""
              }`}
              total={money(stats.total)}
              meta={`${formatDate(range.from, intlLocale)} – ${formatDate(range.to, intlLocale)} · ${t("recordsCount", { count: stats.count })}`}
              average={
                average === undefined
                  ? undefined
                  : t("average", { amount: money(average) })
              }
              comparison={
                comparison
                  ? {
                      badge:
                        totalChange === null
                          ? undefined
                          : formatChange(totalChange),
                      tone:
                        totalChange === null ? "neutral" : toneOf(totalChange),
                      text: t("compare.text", {
                        range: comparisonRange,
                        amount: money(comparison.total),
                      }),
                    }
                  : undefined
              }
              balance={
                hasNoFilters
                  ? {
                      otherLabel: isExpenses
                        ? t("incomeShort")
                        : t("expensesShort"),
                      otherAmount: money(
                        isExpenses ? income.total : expenses.total,
                      ),
                      label: balance >= 0 ? t("balance") : t("overspend"),
                      amount: money(Math.abs(balance)),
                      isPositive: balance >= 0,
                    }
                  : undefined
              }
            />

            <FilterBar
              label={isExpenses ? t("expenseFilter") : t("incomeFilter")}
              closeLabel={tc("close")}
              removeLabel={(name) => t("removeFilter", { name })}
              tags={tags}
              form={filterForm}
            />
          </div>

          <div>
            {stats.count === 0 ? (
              <p className={styles.empty}>
                {isExpenses ? t("emptyExpenses") : t("emptyIncome")}
              </p>
            ) : (
              <div className={styles.cards}>
                <Card
                  title={isExpenses ? t("whereMoneyWent") : t("whereMoneyCame")}
                  description={isExpenses ? t("tapGroup") : undefined}
                >
                  <BreakdownList
                    rows={rows}
                    total={stats.total}
                    formatAmount={money}
                  />
                </Card>

                {stats.months.length > 1 && (
                  <Card title={t("byMonth")}>
                    <MonthColumns
                      tone={tone}
                      legend={t("averageLine", { amount: money(monthAverage) })}
                      columns={stats.months.map((row) => {
                        const [year, month] = row.id.split("-");
                        const short = monthsShort[Number(month) - 1] ?? row.id;

                        return {
                          id: row.id,
                          label: row.label,
                          short: spansYears
                            ? `${short} ${year.slice(2)}`
                            : short,
                          amount: row.amount,
                          amountText: money(row.amount),
                          meta: row.meta,
                        };
                      })}
                    />
                  </Card>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
