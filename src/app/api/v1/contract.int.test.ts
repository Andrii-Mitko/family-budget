import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { Types } from "mongoose";
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { z } from "zod";
import {
  currentMemberSchema,
  expensesTodaySchema,
  homeSchema,
  incomeOverviewSchema,
  monthExpensesSchema,
  pendingMembersSchema,
  settingsSchema,
  statisticsSchema,
} from "@/lib/api-schema";
import { shiftMonth, toMonthKey } from "@/lib/period";
import { BudgetItem } from "@/models/BudgetItem";
import { Category } from "@/models/Category";
import { CategoryGroup } from "@/models/CategoryGroup";
import { Expense } from "@/models/Expense";
import { IncomeEntry } from "@/models/IncomeEntry";
import {
  createFamily,
  createMember,
  getTestDates,
  insertBudgetItem,
  insertExpense,
  insertIncome,
  type TestFamily,
  type TestUser,
} from "@/test/factories";
import * as expensesMonth from "@/app/api/v1/expenses/month/route";
import * as expensesToday from "@/app/api/v1/expenses/today/route";
import * as home from "@/app/api/v1/home/route";
import * as income from "@/app/api/v1/income/route";
import * as me from "@/app/api/v1/me/route";
import * as membersPending from "@/app/api/v1/members/pending/route";
import * as settings from "@/app/api/v1/settings/route";
import * as statistics from "@/app/api/v1/statistics/route";

type TestSession = { user: { id: string; email: string } };

const { getSession } = vi.hoisted(() => ({
  getSession: vi.fn<() => Promise<TestSession | null>>(),
}));

vi.mock("@/lib/auth", () => ({ auth: { api: { getSession } } }));
vi.mock("next/headers", () => ({
  headers: async () => new Headers(),
  cookies: async () => ({ get: () => undefined }),
}));

// Переклади поза Next.js не працюють, а форма відповіді від них не залежить
vi.mock("next-intl/server", () => ({
  getTranslations: async () => (key: string) => key,
}));

type Contract = {
  // undefined — CI підставив схеми застосунку, а він цього маршруту ще не знає
  schema: z.ZodType | undefined;
  get: (request: Request) => Promise<Response>;
  // Параметри адреси, з якими застосунок робить запит
  queries: string[];
  adminOnly?: boolean;
};

const dates = getTestDates();
const month = toMonthKey(dates.today);
const nextMonth = shiftMonth(month, 1);

// Кожен маршрут, відповідь якого читає застосунок
const CONTRACTS: Record<string, Contract> = {
  me: { schema: currentMemberSchema, get: me.GET, queries: [""] },
  home: { schema: homeSchema, get: home.GET, queries: [""] },
  "expenses/today": {
    schema: expensesTodaySchema,
    get: expensesToday.GET,
    queries: [""],
  },
  "expenses/month": {
    schema: monthExpensesSchema,
    get: expensesMonth.GET,
    // Поточний, попередній, закритий і порожній місяці
    queries: [
      `?m=${month}`,
      `?m=${toMonthKey(dates.previous)}`,
      `?m=${toMonthKey(dates.closed)}`,
      "?m=2020-01",
    ],
  },
  income: {
    schema: incomeOverviewSchema,
    get: income.GET,
    queries: ["", `?m=${toMonthKey(dates.previous)}`],
  },
  "members/pending": {
    schema: pendingMembersSchema,
    get: membersPending.GET,
    queries: [""],
    adminOnly: true,
  },
  settings: { schema: settingsSchema, get: settings.GET, queries: [""] },
  statistics: {
    schema: statisticsSchema,
    get: statistics.GET,
    queries: [
      "",
      // Довгий період із середнім за місяць
      `?from=${dates.closed}&to=${dates.today}&ifrom=${dates.closed}&ito=${dates.today}`,
      // Період ще не почався: порівнювати немає з чим
      `?from=${nextMonth}-01&to=${nextMonth}-28&ifrom=${nextMonth}-01&ito=${nextMonth}-28`,
      `?from=${dates.closed}&to=${dates.today}&fixedAll=1`,
    ],
  },
};

let full: TestFamily;
let empty: TestFamily;
let pending: TestUser;

const signIn = (user: TestUser): void => {
  getSession.mockResolvedValue({
    user: { id: user.userId, email: user.email },
  });
};

// Чого бракує застосунку у відповіді; порожній список — усе прочитається
async function getIssues(
  { schema, get }: Contract,
  query: string,
): Promise<unknown[]> {
  const response = await get(
    new Request(`http://localhost/api/v1/test${query}`),
  );

  expect(response.status).toBe(200);

  return schema?.safeParse(await response.json()).error?.issues ?? [];
}

// Сім'я, у якій є всі різновиди записів: приховане, видалене, без необов'язкових полів
async function fillFamily(family: TestFamily): Promise<void> {
  const familyId = new Types.ObjectId(family.familyId);
  const author = {
    familyId,
    createdBy: family.owner.userId,
    updatedBy: family.owner.userId,
  };

  const hiddenGroup = await CategoryGroup.create({
    ...author,
    name: "Подарунки",
    icon: "🎁",
    isHidden: true,
  });
  const hiddenCategory = await Category.create({
    ...author,
    groupId: hiddenGroup._id,
    name: "Іграшки",
    isHidden: true,
  });

  await insertExpense(family.member, family.categoryId, dates.today, 120.5);
  await insertExpense(family.owner, hiddenCategory._id.toString(), dates.today);
  await insertExpense(family.owner, family.categoryId, dates.previous);
  await insertExpense(family.admin, family.categoryId, dates.closed);
  // Категорію цієї витрати видалено
  await insertExpense(
    family.owner,
    new Types.ObjectId().toString(),
    dates.today,
  );
  await Expense.create({
    ...author,
    categoryId: new Types.ObjectId(family.categoryId),
    amount: 60,
    date: dates.today,
    comment: "Подарунок мамі",
    createdByName: family.owner.displayName,
  });
  // Найперші записи були без імені автора
  await Expense.collection.insertOne({
    ...author,
    categoryId: new Types.ObjectId(family.categoryId),
    amount: 30,
    date: dates.today,
    createdAt: new Date(),
  });

  await insertIncome(family.owner, dates.today);
  await insertIncome(family.owner, dates.previous);
  await IncomeEntry.create(
    [
      { title: "Залишок", amount: 500, carryoverFrom: "2020-01-01" },
      { title: "Перевитрата", amount: -200, carryoverFrom: "2020-02-01" },
    ].map((entry) => ({
      ...author,
      ...entry,
      date: dates.current,
      createdByName: "Система",
    })),
  );

  const oldItemId = await insertBudgetItem(family.owner);
  await BudgetItem.create({
    ...author,
    type: "income",
    title: "Зарплата",
    amount: 20_000,
    day: 5,
    remindApp: true,
    remindEmail: true,
    paidMonth: month,
  });
  // Перша стаття з'явилася два місяці тому, тож є знімок попереднього місяця
  await BudgetItem.collection.updateOne(
    { _id: new Types.ObjectId(oldItemId) },
    { $set: { createdAt: new Date(`${dates.closed}T12:00:00Z`) } },
  );
}

beforeAll(async () => {
  full = await createFamily("Повна сім'я");
  empty = await createFamily("Порожня сім'я");
  pending = await createMember(full.familyId, { status: "pending" });
  await fillFamily(full);
});

describe("Відповіді сервера, які читає застосунок", () => {
  it("кожен GET-маршрут має схему", () => {
    const root = fileURLToPath(new URL(".", import.meta.url));
    const routes = readdirSync(root, { recursive: true, encoding: "utf8" })
      .filter((file) => file.endsWith("route.ts"))
      .filter((file) =>
        readFileSync(join(root, file), "utf8").includes("export const GET"),
      )
      .map((file) => file.replaceAll("\\", "/").replace("/route.ts", ""));

    expect(routes.sort()).toEqual(Object.keys(CONTRACTS).sort());
  });

  const cases = Object.entries(CONTRACTS).flatMap(([path, contract]) =>
    contract.queries.map((query) => ({ path, query, contract })),
  );

  it.each(cases)("$path $query", async ({ query, contract }) => {
    for (const family of [full, empty]) {
      const users = contract.adminOnly
        ? [family.owner, family.admin]
        : [family.owner, family.admin, family.member];

      for (const user of users) {
        signIn(user);

        expect(await getIssues(contract, query)).toEqual([]);
      }
    }
  });

  it("новачок, якого ще не прийняли, читає свій профіль", async () => {
    signIn(pending);

    expect(await getIssues(CONTRACTS.me, "")).toEqual([]);
  });

  it("у повній сім'ї справді є всі різновиди даних", async () => {
    signIn(full.owner);

    const read = async (path: string, query = ""): Promise<string> => {
      const response = await CONTRACTS[path].get(
        new Request(`http://localhost/${query}`),
      );

      return JSON.stringify(await response.json());
    };

    expect(await read("income")).toMatch(
      /"surplus".*"deficit"|"deficit".*"surplus"/,
    );
    expect(await read("settings")).toContain('"previous":{"startDate"');
    expect(await read("members/pending")).toContain(pending.memberId);
    expect(await read("expenses/month", "?m=2020-01")).toContain('"closed"');
    expect(
      await read("statistics", `?from=${nextMonth}-01&to=${nextMonth}-28`),
    ).toContain('"comparison":null');
  });
});
