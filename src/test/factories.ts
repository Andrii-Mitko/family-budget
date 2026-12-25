import { randomUUID } from "node:crypto";
import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { getTodayIso } from "@/lib/format";
import {
  getMonthRange,
  getPeriodRange,
  getPreviousPeriod,
  shiftDays,
  shiftMonth,
  toMonthKey,
} from "@/lib/period";
import type { MemberStatus, Role } from "@/lib/permissions";
import type { CurrentUser } from "@/lib/session";
import { BudgetItem } from "@/models/BudgetItem";
import { Category } from "@/models/Category";
import { CategoryGroup } from "@/models/CategoryGroup";
import { Expense } from "@/models/Expense";
import { Family } from "@/models/Family";
import { IncomeEntry } from "@/models/IncomeEntry";
import { Member } from "@/models/Member";

// Користувач для сервісів і його id запису Member
export type TestUser = CurrentUser & { memberId: string };

export type TestFamily = {
  familyId: string;
  owner: TestUser;
  admin: TestUser;
  member: TestUser;
  groupId: string;
  categoryId: string;
};

export type TestDates = {
  today: string;
  tomorrow: string;
  // Перше число поточного, попереднього й закритого (позаминулого) місяця
  current: string;
  previous: string;
  closed: string;
};

type MemberOptions = {
  role?: Role;
  status?: MemberStatus;
  name?: string;
};

// Дати відносно сьогодні, тож тести не залежать від дня запуску
export function getTestDates(): TestDates {
  const today = getTodayIso();

  return {
    today,
    tomorrow: shiftDays(today, 1),
    current: getPeriodRange(today).startDate,
    previous: getPreviousPeriod(today).startDate,
    closed: getMonthRange(shiftMonth(toMonthKey(today), -2)).startDate,
  };
}

export async function createMember(
  familyId: string,
  { role = "member", status = "active", name = role }: MemberOptions = {},
): Promise<TestUser> {
  await connectDB();

  const userId = `user-${randomUUID()}`;
  const member = await Member.create({
    familyId: new Types.ObjectId(familyId),
    userId,
    displayName: name,
    role,
    status,
  });

  return {
    userId,
    familyId,
    displayName: name,
    email: `${userId}@test.local`,
    avatar: null,
    role,
    status,
    memberId: member._id.toString(),
  };
}

// Сім'я з власником, керуючим, учасником і однією категорією
export async function createFamily(
  name = "Тестова сім'я",
): Promise<TestFamily> {
  await connectDB();

  const family = await Family.create({ name });
  const familyId = family._id.toString();

  const owner = await createMember(familyId, {
    role: "owner",
    name: "Власник",
  });
  const admin = await createMember(familyId, {
    role: "admin",
    name: "Керуючий",
  });
  const member = await createMember(familyId, { name: "Учасник" });

  const group = await CategoryGroup.create({
    familyId: family._id,
    name: "Продукти",
    createdBy: owner.userId,
    updatedBy: owner.userId,
  });

  const category = await Category.create({
    familyId: family._id,
    groupId: group._id,
    name: "Овочі",
    createdBy: owner.userId,
    updatedBy: owner.userId,
  });

  return {
    familyId,
    owner,
    admin,
    member,
    groupId: group._id.toString(),
    categoryId: category._id.toString(),
  };
}

// Напряму в базу, оминаючи сервіс: так можна створити запис і в минулому місяці
export async function insertExpense(
  author: TestUser,
  categoryId: string,
  date: string,
  amount = 100,
): Promise<string> {
  await connectDB();

  const expense = await Expense.create({
    familyId: new Types.ObjectId(author.familyId),
    categoryId: new Types.ObjectId(categoryId),
    amount,
    date,
    createdBy: author.userId,
    createdByName: author.displayName,
    updatedBy: author.userId,
  });

  return expense._id.toString();
}

export async function insertIncome(
  author: TestUser,
  date: string,
  amount = 1000,
): Promise<string> {
  await connectDB();

  const entry = await IncomeEntry.create({
    familyId: new Types.ObjectId(author.familyId),
    title: "Зарплата",
    amount,
    date,
    createdBy: author.userId,
    createdByName: author.displayName,
    updatedBy: author.userId,
  });

  return entry._id.toString();
}

export async function insertBudgetItem(
  owner: TestUser,
  amount = 500,
): Promise<string> {
  await connectDB();

  const item = await BudgetItem.create({
    familyId: new Types.ObjectId(owner.familyId),
    type: "fixed",
    title: "Оренда",
    amount,
    createdBy: owner.userId,
    updatedBy: owner.userId,
  });

  return item._id.toString();
}
