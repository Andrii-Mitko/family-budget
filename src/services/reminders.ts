import "server-only";
import * as Sentry from "@sentry/nextjs";
import type { Types } from "mongoose";
import { defaultLocale, isLocale } from "@/i18n/config";
import { auth } from "@/lib/auth";
import { getLastDay } from "@/lib/budget-schedule";
import { connectDB } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { getTodayIso } from "@/lib/format";
import { toMonthKey } from "@/lib/period";
import { buildReminderEmail } from "@/lib/reminder-email";
import { BudgetItem, type BudgetItemDocument } from "@/models/BudgetItem";
import { Member } from "@/models/Member";

type DueItem = BudgetItemDocument & { _id: Types.ObjectId };

export type RemindersResult = { sent: number; failed: number };

const getOwnerEmail = async (
  familyId: Types.ObjectId,
): Promise<string | null> => {
  const owner = await Member.findOne({
    familyId,
    role: "owner",
    status: "active",
  })
    .select("userId")
    .lean();

  if (!owner) {
    return null;
  }

  const { internalAdapter } = await auth.$context;
  const user = await internalAdapter.findUserById(owner.userId);

  return user?.email ?? null;
};

// Один лист власнику сім'ї про всі її статті на сьогодні
async function remindFamily(items: DueItem[], today: string): Promise<boolean> {
  const ids = items.map((item) => item._id);

  // Спершу займаємо статті: повторний запуск того самого дня їх уже не візьме
  const claimed = await BudgetItem.updateMany(
    { _id: { $in: ids }, remindedOn: { $ne: today } },
    { $set: { remindedOn: today } },
    { timestamps: false },
  );

  if (claimed.modifiedCount === 0) {
    return false;
  }

  try {
    const email = await getOwnerEmail(items[0].familyId);

    if (!email) {
      return false;
    }

    const locale = items.find((item) => item.remindLocale)?.remindLocale;

    await sendEmail({
      to: email,
      ...(await buildReminderEmail(
        items,
        isLocale(locale) ? locale : defaultLocale,
      )),
    });

    return true;
  } catch (error) {
    // Лист не пішов: наступний запуск о 13:00 спробує ще раз
    await BudgetItem.updateMany(
      { _id: { $in: ids } },
      { $unset: { remindedOn: 1 } },
      { timestamps: false },
    );

    throw error;
  }
}

// Листи про постійні витрати й доходи, дата яких сьогодні. Уже позначені
// сплаченими пропускаємо
export async function sendDueReminders(
  today: string = getTodayIso(),
): Promise<RemindersResult> {
  await connectDB();

  const month = toMonthKey(today);
  const day = Number(today.slice(8));

  const items: DueItem[] = await BudgetItem.find({
    remindEmail: true,
    // Останній день місяця забирає й дати, яких у ньому немає
    day: day === getLastDay(month) ? { $gte: day } : day,
    paidMonth: { $ne: month },
    remindedOn: { $ne: today },
  })
    .sort({ createdAt: 1 })
    .lean();

  const families = Map.groupBy(items, (item) => item.familyId.toString());
  const result: RemindersResult = { sent: 0, failed: 0 };

  // По черзі: сімей небагато, а Brevo обмежує частоту запитів
  for (const familyItems of families.values()) {
    try {
      if (await remindFamily(familyItems, today)) {
        result.sent += 1;
      }
    } catch (error) {
      // Збій однієї сім'ї не лишає без листа інших
      Sentry.captureException(error);
      result.failed += 1;
    }
  }

  return result;
}
