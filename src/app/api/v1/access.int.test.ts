import { Types } from "mongoose";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { Category } from "@/models/Category";
import { Expense } from "@/models/Expense";
import {
  createFamily,
  createMember,
  getTestDates,
  insertBudgetItem,
  insertExpense,
  type TestFamily,
  type TestUser,
} from "@/test/factories";
import * as accountDelete from "@/app/api/v1/account/delete/route";
import * as budgetItemPaid from "@/app/api/v1/budget-items/[id]/paid/route";
import * as budgetItem from "@/app/api/v1/budget-items/[id]/route";
import * as budgetItemPrevious from "@/app/api/v1/budget-items/previous/[id]/route";
import * as budgetItems from "@/app/api/v1/budget-items/route";
import * as categoryRestore from "@/app/api/v1/categories/[id]/restore/route";
import * as category from "@/app/api/v1/categories/[id]/route";
import * as categories from "@/app/api/v1/categories/route";
import * as expense from "@/app/api/v1/expenses/[id]/route";
import * as expensesMonth from "@/app/api/v1/expenses/month/route";
import * as expenses from "@/app/api/v1/expenses/route";
import * as expensesToday from "@/app/api/v1/expenses/today/route";
import * as groupRestore from "@/app/api/v1/groups/[id]/restore/route";
import * as group from "@/app/api/v1/groups/[id]/route";
import * as groups from "@/app/api/v1/groups/route";
import * as home from "@/app/api/v1/home/route";
import * as incomeEntry from "@/app/api/v1/income/[id]/route";
import * as income from "@/app/api/v1/income/route";
import * as me from "@/app/api/v1/me/route";
import * as memberDelete from "@/app/api/v1/members/[id]/delete/route";
import * as memberRole from "@/app/api/v1/members/[id]/role/route";
import * as member from "@/app/api/v1/members/[id]/route";
import * as membersPending from "@/app/api/v1/members/pending/route";
import * as profileAvatar from "@/app/api/v1/profile/avatar/route";
import * as profile from "@/app/api/v1/profile/route";
import * as inviteCode from "@/app/api/v1/settings/invite-code/route";
import * as settings from "@/app/api/v1/settings/route";
import * as statistics from "@/app/api/v1/statistics/route";

type TestSession = { user: { id: string; email: string } };

// Сесію better-auth підміняємо: тест вирішує, хто «увійшов»
const { getSession } = vi.hoisted(() => ({
  getSession: vi.fn<() => Promise<TestSession | null>>(),
}));

vi.mock("@/lib/auth", () => ({ auth: { api: { getSession } } }));
vi.mock("next/headers", () => ({
  headers: async () => new Headers(),
  cookies: async () => ({ get: () => undefined }),
}));

const dates = getTestDates();

let a: TestFamily;
let b: TestFamily;

const signIn = (user: TestUser | null): void => {
  getSession.mockResolvedValue(
    user ? { user: { id: user.userId, email: user.email } } : null,
  );
};

const request = (method: string, body?: unknown): Request =>
  new Request("http://localhost/api/v1/test", {
    method,
    headers: { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

const withId = (id: string) => ({ params: Promise.resolve({ id }) });

const codeOf = async (response: Response): Promise<string> => {
  const body: unknown = await response.json();

  return typeof body === "object" && body !== null && "code" in body
    ? String(body.code)
    : "";
};

beforeAll(async () => {
  a = await createFamily("Сім'я А");
  b = await createFamily("Сім'я Б");
});

beforeEach(() => {
  getSession.mockReset();
});

describe("API без входу", () => {
  const anyId = new Types.ObjectId().toString();

  // Кожен захищений маршрут мобільного API
  const calls: Array<[string, () => Promise<Response>]> = [
    ["POST account/delete", () => accountDelete.POST(request("POST", {}))],
    ["POST budget-items", () => budgetItems.POST(request("POST", {}))],
    [
      "PATCH budget-items/:id",
      () => budgetItem.PATCH(request("PATCH", {}), withId(anyId)),
    ],
    [
      "PATCH budget-items/:id/paid",
      () => budgetItemPaid.PATCH(request("PATCH", {}), withId(anyId)),
    ],
    [
      "DELETE budget-items/:id",
      () => budgetItem.DELETE(request("DELETE"), withId(anyId)),
    ],
    [
      "PATCH budget-items/previous/:id",
      () => budgetItemPrevious.PATCH(request("PATCH", {}), withId(anyId)),
    ],
    ["POST categories", () => categories.POST(request("POST", {}))],
    [
      "PATCH categories/:id",
      () => category.PATCH(request("PATCH", {}), withId(anyId)),
    ],
    [
      "DELETE categories/:id",
      () => category.DELETE(request("DELETE"), withId(anyId)),
    ],
    [
      "POST categories/:id/restore",
      () => categoryRestore.POST(request("POST"), withId(anyId)),
    ],
    ["POST expenses", () => expenses.POST(request("POST", {}))],
    [
      "PATCH expenses/:id",
      () => expense.PATCH(request("PATCH", {}), withId(anyId)),
    ],
    [
      "DELETE expenses/:id",
      () => expense.DELETE(request("DELETE"), withId(anyId)),
    ],
    ["GET expenses/month", () => expensesMonth.GET(request("GET"))],
    ["GET expenses/today", () => expensesToday.GET(request("GET"))],
    ["POST groups", () => groups.POST(request("POST", {}))],
    [
      "PATCH groups/:id",
      () => group.PATCH(request("PATCH", {}), withId(anyId)),
    ],
    ["DELETE groups/:id", () => group.DELETE(request("DELETE"), withId(anyId))],
    [
      "POST groups/:id/restore",
      () => groupRestore.POST(request("POST"), withId(anyId)),
    ],
    ["GET home", () => home.GET()],
    ["GET income", () => income.GET(request("GET"))],
    ["POST income", () => income.POST(request("POST", {}))],
    [
      "PATCH income/:id",
      () => incomeEntry.PATCH(request("PATCH", {}), withId(anyId)),
    ],
    [
      "DELETE income/:id",
      () => incomeEntry.DELETE(request("DELETE"), withId(anyId)),
    ],
    ["GET me", () => me.GET()],
    [
      "POST members/:id/delete",
      () => memberDelete.POST(request("POST", {}), withId(anyId)),
    ],
    [
      "PATCH members/:id/role",
      () => memberRole.PATCH(request("PATCH", {}), withId(anyId)),
    ],
    [
      "PATCH members/:id",
      () => member.PATCH(request("PATCH", {}), withId(anyId)),
    ],
    ["GET members/pending", () => membersPending.GET()],
    ["POST profile/avatar", () => profileAvatar.POST(request("POST"))],
    ["PATCH profile/avatar", () => profileAvatar.PATCH(request("PATCH", {}))],
    ["DELETE profile/avatar", () => profileAvatar.DELETE()],
    ["PATCH profile", () => profile.PATCH(request("PATCH", {}))],
    ["POST settings/invite-code", () => inviteCode.POST()],
    ["GET settings", () => settings.GET()],
    ["GET statistics", () => statistics.GET(request("GET"))],
  ];

  it.each(calls)("%s повертає 401", async (_name, call) => {
    signIn(null);

    const response = await call();

    expect(response.status).toBe(401);
  });
});

describe("API для заявки в очікуванні", () => {
  it("не пускає до даних сім'ї, доки заявку не схвалено", async () => {
    signIn(await createMember(a.familyId, { status: "pending" }));

    const homeResponse = await home.GET();
    const expenseResponse = await expenses.POST(
      request("POST", {
        categoryId: a.categoryId,
        amount: 10,
        date: dates.today,
      }),
    );

    expect(homeResponse.status).toBe(403);
    expect(await codeOf(homeResponse)).toBe("pending");
    expect(expenseResponse.status).toBe(403);
  });
});

describe("API: ролі", () => {
  it("учасник не керує розділами, категоріями й учасниками", async () => {
    signIn(a.member);

    const responses = [
      await groups.POST(request("POST", { name: "Нове" })),
      await group.PATCH(request("PATCH", { name: "Нове" }), withId(a.groupId)),
      await group.DELETE(request("DELETE"), withId(a.groupId)),
      await categories.POST(
        request("POST", { name: "Нова", groupId: a.groupId }),
      ),
      await category.PATCH(
        request("PATCH", { name: "Нова" }),
        withId(a.categoryId),
      ),
      await category.DELETE(request("DELETE"), withId(a.categoryId)),
      await memberDelete.POST(
        request("POST", { password: "password" }),
        withId(a.admin.memberId),
      ),
    ];

    expect(responses.map((response) => response.status)).toEqual(
      responses.map(() => 403),
    );
    expect(
      await Category.exists({ familyId: a.familyId, name: "Нова" }),
    ).toBeNull();
  });

  it("керуючий не змінює постійні статті, ролі й код запрошення", async () => {
    signIn(a.admin);
    const itemId = await insertBudgetItem(a.owner);

    const responses = [
      await budgetItems.POST(
        request("POST", { type: "fixed", title: "Нова", amount: 10 }),
      ),
      await budgetItem.PATCH(
        request("PATCH", { title: "Нова", amount: 10 }),
        withId(itemId),
      ),
      await budgetItem.DELETE(request("DELETE"), withId(itemId)),
      await budgetItemPaid.PATCH(
        request("PATCH", { paid: true }),
        withId(itemId),
      ),
      await memberRole.PATCH(
        request("PATCH", { role: "admin" }),
        withId(a.member.memberId),
      ),
      await inviteCode.POST(),
    ];

    expect(responses.map((response) => response.status)).toEqual(
      responses.map(() => 403),
    );
  });

  it("керуючий створює розділ", async () => {
    signIn(a.admin);

    const response = await groups.POST(request("POST", { name: "Розваги" }));

    expect(response.status).toBe(201);
  });
});

describe("API: дані іншої сім'ї", () => {
  it("не змінює й не видаляє чужу витрату", async () => {
    const foreignId = await insertExpense(
      b.owner,
      b.categoryId,
      dates.today,
      100,
    );
    signIn(a.owner);

    const patch = await expense.PATCH(
      request("PATCH", {
        categoryId: a.categoryId,
        amount: 999,
        date: dates.today,
      }),
      withId(foreignId),
    );
    const remove = await expense.DELETE(request("DELETE"), withId(foreignId));

    expect(patch.status).toBe(404);
    expect(remove.status).toBe(404);
    expect((await Expense.findById(foreignId).lean())?.amount).toBe(100);
  });

  it("не змінює чужу категорію й розділ", async () => {
    signIn(a.admin);

    const rename = await category.PATCH(
      request("PATCH", { name: "Чуже" }),
      withId(b.categoryId),
    );
    const removeGroup = await group.DELETE(
      request("DELETE"),
      withId(b.groupId),
    );

    expect(rename.status).toBe(404);
    expect(removeGroup.status).toBe(404);
    expect((await Category.findById(b.categoryId).lean())?.name).toBe("Овочі");
  });

  it("не схвалює заявку в чужу сім'ю", async () => {
    const pending = await createMember(b.familyId, { status: "pending" });
    signIn(a.admin);

    const response = await member.PATCH(
      request("PATCH", { status: "active" }),
      withId(pending.memberId),
    );

    expect(response.status).toBe(404);
  });

  it("не видаляє чужу постійну статтю", async () => {
    const foreignItem = await insertBudgetItem(b.owner);
    signIn(a.owner);

    const response = await budgetItem.DELETE(
      request("DELETE"),
      withId(foreignItem),
    );

    expect(response.status).toBe(404);
  });
});
