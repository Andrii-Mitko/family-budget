import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import mongoose, { Types } from "mongoose";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { mongoClient } from "@/lib/mongo-client";
import type { CurrentUser } from "@/lib/session";
import { DeviceLogin } from "@/models/DeviceLogin";
import { Expense } from "@/models/Expense";
import { Family } from "@/models/Family";
import { Member } from "@/models/Member";
import { getTestDates, insertExpense, type TestUser } from "@/test/factories";

process.env.BETTER_AUTH_SECRET = "test-only-secret-not-used-in-production-0000";
process.env.BETTER_AUTH_URL = "http://localhost:3000";

const { client, deletePhotos, setCookie } = vi.hoisted(() => ({
  // Кожна реєстрація з нової адреси, щоб не спрацював ліміт спроб
  client: { number: 0 },
  deletePhotos: vi.fn(async () => undefined),
  setCookie: vi.fn(),
}));

vi.mock("@/lib/email", () => ({ sendEmail: vi.fn(async () => undefined) }));
vi.mock("@/lib/cloudinary", () => ({
  AVATAR_FOLDER: "avatars",
  cloudinary: { api: { delete_resources: deletePhotos } },
}));
vi.mock("next-intl/server", () => ({
  getTranslations: async () => (key: string) => key,
}));
vi.mock("next/headers", () => ({
  headers: async () =>
    new Headers({ "x-forwarded-for": `10.0.0.${client.number}` }),
  cookies: async () => ({ get: () => undefined, set: setCookie }),
}));

const { registerUser } = await import("@/services/registration");
const { deleteOwnAccount, removeFamilyMember } =
  await import("@/services/account");

const PASSWORD = "test-Password-1";
const PHOTO = "https://res.cloudinary.com/test/photo.jpg";

type RealFamily = { owner: CurrentUser; member: TestUser };

// Справжня реєстрація: разом з акаунтом і паролем у колекціях Better Auth
async function register(
  data:
    | { mode: "create"; familyName: string }
    | { mode: "join"; inviteCode: string },
): Promise<TestUser> {
  client.number += 1;
  const email = `person-${client.number}@test.local`;
  const result = await registerUser({
    ...data,
    displayName: `Людина ${client.number}`,
    email,
    password: PASSWORD,
  });

  if (!result.ok) {
    throw new Error(result.code);
  }

  const member = await Member.findOneAndUpdate(
    { userId: result.userId },
    { status: "active", avatar: PHOTO },
    { returnDocument: "after" },
  ).orFail();

  await DeviceLogin.create({
    tokenHash: `hash-${client.number}`,
    userId: member.userId,
    expiresAt: new Date(Date.now() + 60_000),
  });

  return {
    userId: member.userId,
    familyId: member.familyId.toString(),
    displayName: member.displayName,
    email,
    avatar: member.avatar,
    role: member.role,
    status: member.status,
    memberId: member._id.toString(),
  };
}

async function createRealFamily(): Promise<RealFamily> {
  const owner = await register({ mode: "create", familyName: "Сім'я" });
  const family = await Family.findById(owner.familyId).orFail();
  const member = await register({
    mode: "join",
    inviteCode: family.inviteCode ?? "",
  });
  const categoryId = new Types.ObjectId().toString();
  const { today } = getTestDates();

  await insertExpense(owner, categoryId, today);
  await insertExpense(member, categoryId, today);

  return { owner, member };
}

// Уся база, крім лічильників спроб: вони ростуть від самих викликів
async function readDatabase(): Promise<Record<string, unknown[]>> {
  const db = mongoClient.db();
  const collections = await db.listCollections().toArray();
  const entries = await Promise.all(
    collections
      .filter(({ name }) => name.toLowerCase() !== "ratelimits")
      .map(async ({ name }) => [
        name,
        await db.collection(name).find().sort({ _id: 1 }).toArray(),
      ]),
  );

  return Object.fromEntries(entries);
}

// Де в базі ще згадуються ці id
async function findTraces(ids: string[]): Promise<string[]> {
  return Object.entries(await readDatabase())
    .filter(([, documents]) =>
      ids.some((id) => JSON.stringify(documents).includes(id)),
    )
    .map(([name]) => name);
}

// Останній крок видалення, тож усе попереднє вже виконано
const failLastStep = (): void => {
  vi.spyOn(DeviceLogin, "deleteMany").mockRejectedValueOnce(
    new Error("Зв'язок із базою обірвався"),
  );
};

beforeAll(async () => {
  const folder = fileURLToPath(new URL("../models", import.meta.url));

  await Promise.all(
    readdirSync(folder).map(
      (file) => import(`@/models/${file.replace(".ts", "")}`),
    ),
  );
});

beforeEach(() => {
  vi.restoreAllMocks();
  deletePhotos.mockClear();
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

describe("Видалення сім'ї власником", () => {
  it("невірний пароль нічого не видаляє", async () => {
    const { owner } = await createRealFamily();
    const before = await readDatabase();

    expect(await deleteOwnAccount(owner, "wrong-password")).toEqual({
      ok: false,
      code: "invalidPassword",
    });
    expect(await readDatabase()).toEqual(before);
  });

  it("збій на останньому кроці лишає все, як було", async () => {
    const { owner } = await createRealFamily();
    const before = await readDatabase();
    failLastStep();

    expect(await deleteOwnAccount(owner, PASSWORD)).toEqual({
      ok: false,
      code: "unknown",
    });
    expect(await readDatabase()).toEqual(before);
    expect(deletePhotos).not.toHaveBeenCalled();
  });

  it("стирає всі сліди сім'ї й не чіпає іншу", async () => {
    const { owner, member } = await createRealFamily();
    const other = await createRealFamily();
    const familyId = new Types.ObjectId(owner.familyId);

    // Запис сім'ї в кожній моделі, де є familyId: так видно й забуту модель
    for (const model of Object.values(mongoose.models)) {
      if (model.schema.path("familyId")) {
        const userId = new Types.ObjectId().toString();
        await model.collection.insertOne({ familyId, userId });
      }
    }

    expect(await deleteOwnAccount(owner, PASSWORD)).toEqual({ ok: true });
    expect(
      await findTraces([owner.familyId, owner.userId, member.userId]),
    ).toEqual([]);
    expect(deletePhotos).toHaveBeenCalledWith(
      expect.arrayContaining([
        `avatars/${owner.userId}`,
        `avatars/${member.userId}`,
      ]),
      { invalidate: true },
    );

    expect(await findTraces([other.owner.familyId])).toEqual(
      expect.arrayContaining(["expenses", "categories", "families", "members"]),
    );
    expect(await findTraces([other.member.userId])).toEqual(
      expect.arrayContaining(["user", "account", "devicelogins"]),
    );
  });
});

describe("Видалення одного учасника", () => {
  it("збій на останньому кроці лишає акаунт та ім'я в записах", async () => {
    const { owner, member } = await createRealFamily();
    const before = await readDatabase();
    failLastStep();

    expect(await removeFamilyMember(owner, member.memberId, PASSWORD)).toEqual({
      ok: false,
      code: "unknown",
    });
    expect(await readDatabase()).toEqual(before);
  });

  it("після видалення витрата лишається, але без імені й акаунта", async () => {
    const { member } = await createRealFamily();

    expect(await deleteOwnAccount(member, PASSWORD)).toEqual({ ok: true });
    // createdBy лишається, щоб витрати однієї людини не змішалися з іншими
    expect(await findTraces([member.userId])).toEqual(["expenses"]);
    expect(
      (await Expense.findOne({ createdBy: member.userId }).lean())
        ?.createdByName,
    ).toBe("—");
    expect(await Family.countDocuments({ _id: member.familyId })).toBe(1);
  });
});
