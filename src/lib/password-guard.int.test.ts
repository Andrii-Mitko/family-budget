import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { sendEmail } from "@/lib/email";
import { mongoClient } from "@/lib/mongo-client";

process.env.BETTER_AUTH_SECRET = "test-only-secret-not-used-in-production-0000";
process.env.BETTER_AUTH_URL = "http://localhost:3000";

vi.mock("@/lib/email", () => ({ sendEmail: vi.fn(async () => undefined) }));
vi.mock("next-intl/server", () => ({
  getTranslations: async () => (key: string) => key,
}));

const EMAIL = "victim@test.local";
const PASSWORD = "test-Password-1";
const LIMIT = 20;

let auth: (typeof import("@/lib/auth"))["auth"];
let requests = 0;

// Кожен запит іде з нової IP-адреси
const post = (path: string, body: unknown, cookie = ""): Promise<Response> => {
  requests += 1;

  return auth.handler(
    new Request(`http://localhost:3000/api/auth${path}`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "http://localhost:3000",
        "x-forwarded-for": `10.0.${Math.floor(requests / 250)}.${requests % 250}`,
        cookie,
      },
      body: JSON.stringify(body),
    }),
  );
};

const signIn = async (password: string, email = EMAIL): Promise<number> =>
  (await post("/sign-in/email", { email, password })).status;

const failTimes = async (times: number): Promise<number[]> => {
  const statuses: number[] = [];

  for (let attempt = 0; attempt < times; attempt += 1) {
    statuses.push(await signIn(`wrong-${attempt}`));
  }

  return statuses;
};

const register = async (email: string): Promise<void> => {
  await post("/sign-up/email", { email, password: PASSWORD, name: "Тест" });
  await mongoClient
    .db()
    .collection("user")
    .updateOne({ email }, { $set: { emailVerified: true } });
};

const getResetToken = async (): Promise<string> => {
  vi.mocked(sendEmail).mockClear();
  await post("/request-password-reset", { email: EMAIL });
  const html = vi.mocked(sendEmail).mock.calls[0]?.[0].htmlContent ?? "";

  return /reset-password\/([^?"]+)/.exec(html)?.[1] ?? "";
};

beforeAll(async () => {
  ({ auth } = await import("@/lib/auth"));
  await register(EMAIL);
  await register("neighbour@test.local");
});

beforeEach(async () => {
  await mongoClient.db().collection("ratelimits").deleteMany({});
});

describe("Підбір пароля до одного акаунта", () => {
  it("21-ша спроба з нової адреси зупиняється, навіть із правильним паролем", async () => {
    expect(await failTimes(LIMIT)).toEqual(Array(LIMIT).fill(401));

    expect(await signIn("wrong")).toBe(429);
    expect(await signIn(PASSWORD)).toBe(429);
    expect(await signIn(PASSWORD, "Victim@Test.local")).toBe(429);
    // Інший акаунт це не зачіпає
    expect(await signIn(PASSWORD, "neighbour@test.local")).toBe(200);
  });

  it("одночасні спроби теж рахуються", async () => {
    const statuses = await Promise.all(
      Array.from({ length: 30 }, (_, index) => signIn(`wrong-${index}`)),
    );

    expect(statuses.filter((status) => status === 401)).toHaveLength(LIMIT);
    expect(statuses.filter((status) => status === 429)).toHaveLength(10);
  });

  it("форма сайту й запити ззовні мають спільний лічильник", async () => {
    await failTimes(LIMIT);

    await expect(
      auth.api.signInEmail({ body: { email: EMAIL, password: PASSWORD } }),
    ).rejects.toMatchObject({ statusCode: 429 });
  });

  it("для неіснуючої пошти відповіді ті самі", async () => {
    const email = "nobody@test.local";
    const statuses = await Promise.all(
      Array.from({ length: LIMIT }, () => signIn("wrong", email)),
    );

    expect(statuses).toEqual(Array(LIMIT).fill(401));
    expect(await signIn("wrong", email)).toBe(429);
  });

  it("успішний вхід обнуляє лічильник", async () => {
    await failTimes(LIMIT - 1);
    expect(await signIn(PASSWORD)).toBe(200);

    expect(await failTimes(LIMIT)).toEqual(Array(LIMIT).fill(401));
  });

  it("відновлення пароля одразу повертає доступ власнику", async () => {
    await failTimes(LIMIT + 1);

    const response = await post("/reset-password", {
      token: await getResetToken(),
      newPassword: PASSWORD,
    });

    expect(response.status).toBe(200);
    expect(await signIn(PASSWORD)).toBe(200);
  });
});

describe("Найпоширеніші паролі", () => {
  const tooCommon = { code: "PASSWORD_TOO_COMMON" };

  it("не приймаються під час реєстрації, відновлення й зміни", async () => {
    const signUp = await post("/sign-up/email", {
      email: "new@test.local",
      password: "12345678",
      name: "Тест",
    });
    expect(signUp.status).toBe(400);
    expect(await signUp.json()).toMatchObject(tooCommon);

    const token = await getResetToken();
    const reset = await post("/reset-password", {
      token,
      newPassword: "Password1",
    });
    expect(await reset.json()).toMatchObject(tooCommon);
    // Посилання з листа після відмови ще діє
    expect(
      (await post("/reset-password", { token, newPassword: PASSWORD })).status,
    ).toBe(200);

    const session = await post("/sign-in/email", {
      email: EMAIL,
      password: PASSWORD,
    });
    const cookie = session.headers
      .getSetCookie()
      .map((value) => value.split(";")[0])
      .join("; ");
    const change = await post(
      "/change-password",
      { currentPassword: PASSWORD, newPassword: "qwerty123" },
      cookie,
    );
    expect(await change.json()).toMatchObject(tooCommon);
  });

  it("старий простий пароль ще пускає", async () => {
    const { password } = await auth.$context;
    const user = await mongoClient
      .db()
      .collection("user")
      .findOne({ email: "neighbour@test.local" });
    await mongoClient
      .db()
      .collection("account")
      .updateOne(
        { userId: user?._id },
        { $set: { password: await password.hash("12345678") } },
      );

    expect(await signIn("12345678", "neighbour@test.local")).toBe(200);
  });
});
