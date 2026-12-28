import { headers } from "next/headers";
import mongoose, { Types, type ClientSession } from "mongoose";
import { auth } from "@/lib/auth";
import { AVATAR_FOLDER, cloudinary } from "@/lib/cloudinary";
import { connectDB } from "@/lib/db";
import { revokeDeviceLogins } from "@/lib/device-login";
import { mongoClient } from "@/lib/mongo-client";
import { canManageAdmins } from "@/lib/permissions";
import type { CurrentUser } from "@/lib/session";
import { AuditLog } from "@/models/AuditLog";
import { BudgetItem } from "@/models/BudgetItem";
import { Category } from "@/models/Category";
import { CategoryGroup } from "@/models/CategoryGroup";
import { Expense } from "@/models/Expense";
import { Family } from "@/models/Family";
import { Member } from "@/models/Member";
import { PeriodSnapshot } from "@/models/PeriodSnapshot";
import { IncomeEntry } from "@/models/IncomeEntry";

// Заглушка замість імені там, де записи лишаються в сім'ї
const DELETED_NAME = "—";

// Усе, що належить сім'ї. Нову модель із familyId треба додати й сюди,
// про забуту нагадає account.int.test.ts
const FAMILY_MODELS = [
  Expense,
  IncomeEntry,
  Category,
  CategoryGroup,
  BudgetItem,
  PeriodSnapshot,
  AuditLog,
  Member,
];

const hasPhoto = (avatar: string | null | undefined): boolean =>
  Boolean(avatar?.startsWith("http"));

export async function verifyPassword(
  userId: string,
  password: string,
): Promise<boolean> {
  const ctx = await auth.$context;
  const accounts = await ctx.internalAdapter.findAccounts(userId);
  const credential = accounts.find((a) => a.providerId === "credential");

  if (!credential?.password) {
    return false;
  }

  return ctx.password.verify({ hash: credential.password, password });
}

// Better Auth видаляє користувача у власній транзакції, до нашої її не долучити,
// тому його колекції чистимо напряму, як це робить його адаптер для MongoDB
const deleteAuthUsers = async (
  userIds: string[],
  session: ClientSession,
): Promise<void> => {
  const db = mongoClient.db();
  const ids = userIds.map((id) => new Types.ObjectId(id));
  const owned = { userId: { $in: ids } };

  await db.collection("session").deleteMany(owned, { session });
  await db.collection("account").deleteMany(owned, { session });
  await db.collection("user").deleteMany({ _id: { $in: ids } }, { session });
  await revokeDeviceLogins(userIds, session);
};

const signOutCurrent = async (): Promise<void> => {
  await auth.api.signOut({ headers: await headers() }).catch(() => undefined);
};

// Записи людини лишаються в сім'ї, але без її імені
const anonymizeRecords = async (
  familyId: Types.ObjectId,
  userId: string,
  session: ClientSession,
): Promise<void> => {
  await Expense.updateMany(
    { familyId, createdBy: userId },
    { createdByName: DELETED_NAME },
    { session },
  );
  await IncomeEntry.updateMany(
    { familyId, createdBy: userId },
    { createdByName: DELETED_NAME },
    { session },
  );
  await AuditLog.updateMany(
    { familyId, actorId: userId },
    { actorName: DELETED_NAME },
    { session },
  );
};

type RemovedMember = { userId: string; avatar?: string | null };

// Фото лежать у Cloudinary, до транзакції не входять. Якщо сервіс не відповів,
// лишиться зайвий файл, а не половина сім'ї
const removePhotos = async (members: RemovedMember[]): Promise<void> => {
  const photos = members
    .filter(({ avatar }) => hasPhoto(avatar))
    .map(({ userId }) => `${AVATAR_FOLDER}/${userId}`);

  if (photos.length === 0) return;

  await cloudinary.api
    .delete_resources(photos, { invalidate: true })
    .catch(() => undefined);
};

// Транзакція: або зникає вся сім'я, або нічого. Операції в ній ідуть по черзі,
// одночасних MongoDB не підтримує
const deleteFamily = (familyId: Types.ObjectId): Promise<RemovedMember[]> =>
  mongoose.connection.transaction(async (session) => {
    const members = await Member.find({ familyId })
      .select("userId avatar")
      .session(session)
      .lean();

    for (const { collection } of FAMILY_MODELS) {
      await collection.deleteMany({ familyId }, { session });
    }

    await Family.deleteOne({ _id: familyId }, { session });
    await deleteAuthUsers(
      members.map((member) => member.userId),
      session,
    );

    return members;
  });

// Акаунт зникає, витрати й доходи лишаються в сім'ї без імені
const deleteMember = (
  familyId: Types.ObjectId,
  { userId, avatar }: RemovedMember,
): Promise<RemovedMember[]> =>
  mongoose.connection.transaction(async (session) => {
    await anonymizeRecords(familyId, userId, session);
    await Member.deleteOne({ familyId, userId }, { session });
    await deleteAuthUsers([userId], session);

    return [{ userId, avatar }];
  });

export async function deleteAccount(user: CurrentUser): Promise<void> {
  await connectDB();

  const familyId = new Types.ObjectId(user.familyId);

  // Власник видаляє всю сім'ю разом з акаунтами учасників
  const removed = canManageAdmins(user.role)
    ? await deleteFamily(familyId)
    : await deleteMember(familyId, user);

  // Лише після успіху: якщо видалення не вдалося, людина лишається в акаунті
  await signOutCurrent();
  await removePhotos(removed);
}

// Акаунт іншого учасника: людина більше не увійде (сесії теж видаляються).
// Права перевіряє той, хто викликає
export async function deleteMemberAccount(
  familyId: string,
  member: RemovedMember,
): Promise<void> {
  await connectDB();

  await removePhotos(await deleteMember(new Types.ObjectId(familyId), member));
}
