import { beforeAll, describe, expect, it, vi } from "vitest";
import { mongoClient } from "@/lib/mongo-client";
import { DeviceLogin } from "@/models/DeviceLogin";

process.env.BETTER_AUTH_SECRET = "test-only-secret-not-used-in-production-0000";
process.env.BETTER_AUTH_URL = "http://localhost:3000";

vi.mock("@/lib/email", () => ({ sendEmail: vi.fn(async () => undefined) }));
vi.mock("next-intl/server", () => ({
  getTranslations: async () => (key: string) => key,
}));

const EMAIL = "device@test.local";
const PASSWORD = "test-Password-1";

type Auth = (typeof import("@/lib/auth"))["auth"];

let auth: Auth;
let cookie: string;
let userId: string;

// Запит до справжнього обробника Better Auth, як його бачить застосунок
const call = async (
  path: string,
  body: unknown = {},
  headers: Record<string, string> = {},
) =>
  auth.handler(
    new Request(`http://localhost:3000/api/auth${path}`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "http://localhost:3000",
        ...headers,
      },
      body: JSON.stringify(body),
    }),
  );

const getCookie = (response: Response): string =>
  response.headers
    .getSetCookie()
    .map((value) => value.split(";")[0])
    .join("; ");

const getSessionUser = async (value: string) =>
  (await auth.api.getSession({ headers: new Headers({ cookie: value }) }))?.user
    .id;

const createKey = async () => {
  const response = await call("/device-login/create", {}, { cookie });

  return (await response.json()) as { id: string; token: string };
};

const createToken = async (): Promise<string> => (await createKey()).token;

beforeAll(async () => {
  ({ auth } = await import("@/lib/auth"));

  await call("/sign-up/email", {
    email: EMAIL,
    password: PASSWORD,
    name: "Тест",
  });
  await mongoClient
    .db()
    .collection("user")
    .updateOne({ email: EMAIL }, { $set: { emailVerified: true } });

  const response = await call("/sign-in/email", {
    email: EMAIL,
    password: PASSWORD,
  });
  cookie = getCookie(response);
  userId = (await getSessionUser(cookie)) ?? "";
});

describe("Ключ пристрою для входу за відбитком", () => {
  it("без сесії ключ не видається", async () => {
    expect((await call("/device-login/create")).status).toBe(401);
  });

  it("ключ дає нову сесію того самого користувача, у базі лише хеш", async () => {
    const token = await createToken();
    const response = await call("/device-login/sign-in", { token });

    expect(userId).not.toBe("");
    expect(response.status).toBe(200);
    expect(await getSessionUser(getCookie(response))).toBe(userId);
    // Відповідь не повторює ані ключа, ані сесії
    expect(await response.json()).toEqual({ success: true });

    const stored = JSON.stringify(await DeviceLogin.find({ userId }).lean());
    expect(stored).not.toContain(token);
  });

  it("чужий, відкликаний і прострочений ключі не пускають", async () => {
    expect((await call("/device-login/sign-in", { token: "x" })).status).toBe(
      401,
    );

    const { id, token } = await createKey();
    // Без сесії відкликати не можна, id самого по собі замало
    expect((await call("/device-login/revoke", { id })).status).toBe(401);
    expect((await call("/device-login/sign-in", { token })).status).toBe(200);

    await call("/device-login/revoke", { id }, { cookie });
    expect((await call("/device-login/sign-in", { token })).status).toBe(401);

    await DeviceLogin.deleteMany({ userId });
    const expired = await createToken();
    await DeviceLogin.updateMany(
      { userId },
      { expiresAt: new Date(Date.now() - 1000) },
    );
    expect(
      (await call("/device-login/sign-in", { token: expired })).status,
    ).toBe(401);
  });

  it("зміна пароля стирає всі ключі", async () => {
    const token = await createToken();
    const response = await call(
      "/change-password",
      { currentPassword: PASSWORD, newPassword: "test-Password-2" },
      { cookie },
    );

    expect(response.status).toBe(200);
    expect((await call("/device-login/sign-in", { token })).status).toBe(401);
  });

  it("скидання пароля листом стирає всі ключі", async () => {
    const token = await createToken();
    const { onPasswordReset } = auth.options.emailAndPassword;
    await onPasswordReset({
      user: { id: userId, email: EMAIL } as Parameters<
        typeof onPasswordReset
      >[0]["user"],
    });

    expect((await call("/device-login/sign-in", { token })).status).toBe(401);
  });
});
