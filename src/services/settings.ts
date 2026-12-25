import "server-only";
import { Types } from "mongoose";
import type { Locale } from "@/i18n/config";
import { writeAudit } from "@/lib/audit";
import { clampDay } from "@/lib/budget-schedule";
import { connectDB } from "@/lib/db";
import { regenerateInviteCode } from "@/lib/family";
import { getTodayIso } from "@/lib/format";
import { getPreviousPeriod, toMonthKey } from "@/lib/period";
import { closePastPeriods, recalculateCarryover } from "@/lib/period-history";
import type { CurrentUser } from "@/lib/session";
import { BudgetItem, type BudgetItemDocument } from "@/models/BudgetItem";
import { Member } from "@/models/Member";
import { PeriodSnapshot } from "@/models/PeriodSnapshot";

// Права перевіряє той, хто викликає: action через requireOwner,
// API через requireApiOwner. Сервіс лише виконує дію в межах сім'ї

export type BudgetItemType = "income" | "fixed";

export type BudgetItemInput = {
  title: string;
  amount: number;
  // Число місяця; null вимикає дату, undefined лишає збережене
  day?: number | null;
  remindApp?: boolean;
  remindEmail?: boolean;
  // Мова, якою надсилати лист-нагадування
  locale?: Locale;
};

export type SettingsResult =
  { ok: true; id: string } | { ok: false; code: "notFound" };

const toId = (id: string): Types.ObjectId => new Types.ObjectId(id);

/* ---------- Код запрошення ---------- */

export async function regenerateFamilyCode(
  owner: CurrentUser,
): Promise<string> {
  const code = await regenerateInviteCode(owner.familyId);

  await writeAudit({
    actor: owner,
    action: "family.regenerateInviteCode",
    entity: "Family",
    entityId: owner.familyId,
  });

  return code;
}

/* ---------- Постійні доходи й витрати ---------- */

type ScheduleFields = Pick<
  BudgetItemDocument,
  "day" | "remindApp" | "remindEmail" | "remindLocale"
>;

type ScheduleUpdate = {
  $set: ScheduleFields;
  $unset?: Partial<Record<keyof ScheduleFields, 1>>;
};

// Дата й нагадування для запису в базу
function getScheduleUpdate(
  { day, remindApp, remindEmail, locale }: BudgetItemInput,
  storedDay?: number,
): ScheduleUpdate {
  if (day === undefined) {
    return { $set: {} };
  }

  // Без дати нагадувати немає про що
  if (day === null) {
    return {
      $set: {},
      $unset: { day: 1, remindApp: 1, remindEmail: 1, remindLocale: 1 },
    };
  }

  // У лютому 31 число показується як 28: якщо його не чіпали, лишається 31
  const month = toMonthKey(getTodayIso());
  const isUntouched =
    storedDay !== undefined && clampDay(storedDay, month) === day;

  return {
    $set: {
      day: isUntouched ? storedDay : day,
      remindApp: remindApp ?? false,
      remindEmail: remindEmail ?? false,
      ...(locale && { remindLocale: locale }),
    },
  };
}

export async function addBudgetItem(
  owner: CurrentUser,
  type: BudgetItemType,
  data: BudgetItemInput,
): Promise<SettingsResult> {
  await connectDB();

  const { title, amount } = data;
  const schedule = getScheduleUpdate(data).$set;

  const item = await BudgetItem.create({
    type,
    title,
    amount,
    ...schedule,
    familyId: toId(owner.familyId),
    createdBy: owner.userId,
    updatedBy: owner.userId,
  });

  await writeAudit({
    actor: owner,
    action: "budgetItem.create",
    entity: "BudgetItem",
    entityId: item._id.toString(),
    details: { type, title, amount, ...schedule },
  });

  return { ok: true, id: item._id.toString() };
}

export async function updateBudgetItem(
  owner: CurrentUser,
  id: string,
  data: BudgetItemInput,
): Promise<SettingsResult> {
  await connectDB();

  // Спочатку фіксуємо минулі періоди зі старою сумою
  await closePastPeriods(owner.familyId);

  const { title, amount } = data;
  // Фільтр по familyId не дає змінити чужий запис
  const filter = { _id: id, familyId: toId(owner.familyId) };
  const stored = await BudgetItem.findOne(filter).select("day").lean();
  const { $set: schedule, $unset } = getScheduleUpdate(data, stored?.day);

  // Повертається стара версія
  const previous = await BudgetItem.findOneAndUpdate(filter, {
    $set: { title, amount, updatedBy: owner.userId, ...schedule },
    ...($unset && { $unset }),
  });

  if (!previous) {
    return { ok: false, code: "notFound" };
  }

  await writeAudit({
    actor: owner,
    action: "budgetItem.update",
    entity: "BudgetItem",
    entityId: id,
    details: {
      type: previous.type,
      from: {
        title: previous.title,
        amount: previous.amount,
        day: previous.day ?? null,
      },
      to: {
        title,
        amount,
        day: data.day === undefined ? (previous.day ?? null) : data.day,
      },
    },
  });

  return { ok: true, id };
}

// «Сплачено» (для доходу «Отримано») за поточний місяць. На залишок не впливає:
// сума статті врахована з першого дня місяця
export async function setBudgetItemPaid(
  owner: CurrentUser,
  id: string,
  paid: boolean,
): Promise<SettingsResult> {
  await connectDB();

  const month = toMonthKey(getTodayIso());
  const item = await BudgetItem.findOneAndUpdate(
    { _id: id, familyId: toId(owner.familyId) },
    paid
      ? { $set: { paidMonth: month, updatedBy: owner.userId } }
      : { $unset: { paidMonth: 1 }, $set: { updatedBy: owner.userId } },
  );

  if (!item) {
    return { ok: false, code: "notFound" };
  }

  await writeAudit({
    actor: owner,
    action: "budgetItem.setPaid",
    entity: "BudgetItem",
    entityId: id,
    details: { type: item.type, title: item.title, month, paid },
  });

  return { ok: true, id };
}

export async function deleteBudgetItem(
  owner: CurrentUser,
  id: string,
): Promise<SettingsResult> {
  await connectDB();

  // Спочатку фіксуємо минулі періоди з цією статтею
  await closePastPeriods(owner.familyId);

  const item = await BudgetItem.findOneAndDelete({
    _id: id,
    familyId: toId(owner.familyId),
  });

  if (!item) {
    return { ok: false, code: "notFound" };
  }

  await writeAudit({
    actor: owner,
    action: "budgetItem.delete",
    entity: "BudgetItem",
    entityId: id,
    details: { type: item.type, title: item.title, amount: item.amount },
  });

  return { ok: true, id };
}

// Стаття попереднього місяця: змінюється знімок, а не сама стаття
export async function updatePreviousItem(
  owner: CurrentUser,
  id: string,
  { title, amount }: BudgetItemInput,
): Promise<SettingsResult> {
  await connectDB();

  const period = getPreviousPeriod(getTodayIso());
  const snapshot = await PeriodSnapshot.findOne({
    familyId: toId(owner.familyId),
    from: period.startDate,
  })
    .select("items")
    .lean();

  const item = snapshot?.items.find(
    (snapshotItem) => snapshotItem.budgetItemId.toString() === id,
  );

  if (!snapshot || !item) {
    return { ok: false, code: "notFound" };
  }

  await PeriodSnapshot.updateOne(
    { _id: snapshot._id, "items.budgetItemId": item.budgetItemId },
    { $set: { "items.$.title": title, "items.$.amount": amount } },
  );

  await writeAudit({
    actor: owner,
    action: "snapshotItem.update",
    entity: "PeriodSnapshot",
    entityId: snapshot._id.toString(),
    details: {
      period: period.startDate,
      type: item.type,
      from: { title: item.title, amount: item.amount },
      to: { title, amount },
    },
  });

  // Залишок попереднього місяця змінився — оновлюємо перенос у поточний
  await recalculateCarryover(owner.familyId, period);

  return { ok: true, id };
}

/* ---------- Ролі учасників ---------- */

// Права керуючого видає й знімає лише глава сім’ї; самого власника не чіпаємо
export async function setMemberRole(
  owner: CurrentUser,
  id: string,
  role: "admin" | "member",
): Promise<SettingsResult> {
  await connectDB();

  const member = await Member.findOneAndUpdate(
    {
      _id: id,
      familyId: toId(owner.familyId),
      status: "active",
      role: { $ne: "owner" },
    },
    { role },
  );

  if (!member) {
    return { ok: false, code: "notFound" };
  }

  await writeAudit({
    actor: owner,
    action: "member.setRole",
    entity: "Member",
    entityId: id,
    details: { displayName: member.displayName, from: member.role, to: role },
  });

  return { ok: true, id };
}
