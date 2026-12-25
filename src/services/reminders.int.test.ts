import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/api/cron/reminders/route";
import { connectDB } from "@/lib/db";
import { BudgetItem } from "@/models/BudgetItem";
import { sendDueReminders } from "@/services/reminders";
import {
  createFamily,
  insertBudgetItem,
  type TestFamily,
} from "@/test/factories";

type Email = { to: string; subject: string; htmlContent: string };

const { sendEmail } = vi.hoisted(() => ({
  sendEmail: vi.fn<(email: Email) => Promise<void>>(),
}));

vi.mock("@/lib/email", () => ({ sendEmail }));
vi.mock("@sentry/nextjs", () => ({ captureException: vi.fn() }));
// Пошта користувача лежить у better-auth: у тесті вона складається з його id
vi.mock("@/lib/auth", () => ({
  auth: {
    $context: Promise.resolve({
      internalAdapter: {
        findUserById: async (id: string) => ({ email: `${id}@test.local` }),
      },
    }),
  },
}));

const TODAY = "2027-01-10";

const addItem = async (
  { owner }: TestFamily,
  fields: Record<string, unknown> = {},
): Promise<string> => {
  const id = await insertBudgetItem(owner, 2500);

  await BudgetItem.updateOne(
    { _id: id },
    { day: 10, remindEmail: true, ...fields },
  );

  return id;
};

const emailsTo = ({ owner }: TestFamily): Email[] =>
  sendEmail.mock.calls
    .map(([email]) => email)
    .filter((email) => email.to === owner.email);

beforeEach(async () => {
  sendEmail.mockReset();
  sendEmail.mockResolvedValue(undefined);
  // Розклад бере статті всіх сімей, тож старі не мають заважати
  await connectDB();
  await BudgetItem.deleteMany({});
});

describe("Листи-нагадування про постійні статті", () => {
  it("надсилає один лист лише власнику, з усіма статтями на сьогодні", async () => {
    const family = await createFamily();
    await addItem(family, { title: "Квартплата" });
    await addItem(family, { title: "Зарплата", type: "income" });
    await addItem(family, { title: "Кредит", day: 11 });

    expect(await sendDueReminders(TODAY)).toEqual({ sent: 1, failed: 0 });

    expect(sendEmail).toHaveBeenCalledTimes(1);
    const [email] = emailsTo(family);
    expect(email.htmlContent).toContain("Сьогодні оплата");
    expect(email.htmlContent).toContain("Квартплата");
    expect(email.htmlContent).toContain("Сьогодні очікується");
    expect(email.htmlContent).toContain("Зарплата");
    expect(email.htmlContent).not.toContain("Кредит");
  });

  it("не змішує статті різних сімей", async () => {
    const a = await createFamily("Сім'я А");
    const b = await createFamily("Сім'я Б");
    await addItem(a, { title: "Стаття А" });
    await addItem(b, { title: "Стаття Б" });

    await sendDueReminders(TODAY);

    expect(emailsTo(a)).toHaveLength(1);
    expect(emailsTo(a)[0].subject).toContain("Стаття А");
    expect(emailsTo(a)[0].htmlContent).not.toContain("Стаття Б");
    expect(emailsTo(b)).toHaveLength(1);
  });

  it("повторний запуск того самого дня нічого не дублює", async () => {
    const family = await createFamily();
    await addItem(family);

    await sendDueReminders(TODAY);
    expect(await sendDueReminders(TODAY)).toEqual({ sent: 0, failed: 0 });
    expect(sendEmail).toHaveBeenCalledTimes(1);

    // А наступного місяця нагадує знову
    await sendDueReminders("2027-02-10");
    expect(sendEmail).toHaveBeenCalledTimes(2);
  });

  it("після збою пошти наступний запуск надсилає лист", async () => {
    const family = await createFamily();
    await addItem(family);
    sendEmail.mockRejectedValueOnce(new Error("Brevo недоступний"));

    expect(await sendDueReminders(TODAY)).toEqual({ sent: 0, failed: 1 });
    expect(await sendDueReminders(TODAY)).toEqual({ sent: 1, failed: 0 });
  });

  it("пропускає сплачені цього місяця й вимкнені", async () => {
    const family = await createFamily();
    await addItem(family, { paidMonth: "2027-01" });
    await addItem(family, { remindEmail: false, remindApp: true });

    await sendDueReminders(TODAY);
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it("31 число в лютому нагадує 28-го", async () => {
    const family = await createFamily();
    await addItem(family, { day: 31 });

    await sendDueReminders("2027-02-27");
    expect(sendEmail).not.toHaveBeenCalled();

    await sendDueReminders("2027-02-28");
    expect(sendEmail).toHaveBeenCalledTimes(1);
  });

  it("екранує назву статті й пише мовою власника", async () => {
    const family = await createFamily();
    await addItem(family, { title: "<b>Rent</b>", remindLocale: "en" });

    await sendDueReminders(TODAY);

    const [email] = emailsTo(family);
    expect(email.htmlContent).toContain("&lt;b&gt;Rent&lt;/b&gt;");
    expect(email.htmlContent).not.toContain("<b>Rent");
    expect(email.subject).toContain("Due today");
  });
});

describe("Маршрут розкладу", () => {
  const call = (authorization?: string) =>
    GET(
      new Request("http://localhost/api/cron/reminders", {
        headers: authorization ? { authorization } : {},
      }),
    );

  it("закритий без секрету, зокрема коли його не задано", async () => {
    vi.stubEnv("CRON_SECRET", "");
    expect((await call("Bearer ")).status).toBe(401);
    expect((await call("Bearer undefined")).status).toBe(401);

    vi.stubEnv("CRON_SECRET", "test-secret");
    expect((await call()).status).toBe(401);
    expect((await call("Bearer wrong")).status).toBe(401);
    expect((await call("Bearer test-secret")).status).toBe(200);

    vi.unstubAllEnvs();
  });
});
