import { headers } from "next/headers";
import { Types } from "mongoose";
import { auth } from "@/lib/auth";
import { AVATAR_FOLDER, cloudinary } from "@/lib/cloudinary";
import { connectDB } from "@/lib/db";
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

const deleteAuthUsers = async (userIds: string[]): Promise<void> => {
  const ctx = await auth.$context;
  await Promise.all(userIds.map((id) => ctx.internalAdapter.deleteUser(id)));
};

const signOutCurrent = async (): Promise<void> => {
  await auth.api.signOut({ headers: await headers() }).catch(() => undefined);
};

const removePhotos = async (userIds: string[]): Promise<void> => {
  if (userIds.length === 0) return;

  await cloudinary.api
    .delete_resources(
      userIds.map((id) => `${AVATAR_FOLDER}/${id}`),
      { invalidate: true },
    )
    .catch(() => undefined);
};

export async function deleteAccount(user: CurrentUser): Promise<void> {
  await connectDB();

  const familyId = new Types.ObjectId(user.familyId);

  // Власник: видаляємо всю сім'ю разом з акаунтами учасників
  if (canManageAdmins(user.role)) {
    const members = await Member.find({ familyId })
      .select("userId avatar")
      .lean();
    const otherIds = members
      .map((member) => member.userId)
      .filter((id) => id !== user.userId);

    await Promise.all([
      Expense.deleteMany({ familyId }),
      IncomeEntry.deleteMany({ familyId }),
      Category.deleteMany({ familyId }),
      CategoryGroup.deleteMany({ familyId }),
      BudgetItem.deleteMany({ familyId }),
      PeriodSnapshot.deleteMany({ familyId }),
      AuditLog.deleteMany({ familyId }),
    ]);

    // Свій акаунт видаляємо останнім, щоб при збої можна було повторити
    await deleteAuthUsers(otherIds);
    await signOutCurrent();
    await deleteAuthUsers([user.userId]);

    await Promise.all([
      Member.deleteMany({ familyId }),
      Family.deleteOne({ _id: familyId }),
    ]);

    await removePhotos(
      members.filter((m) => hasPhoto(m.avatar)).map((m) => m.userId),
    );
    return;
  }

  // Учасник або керуючий: витрати лишаються, але без імені
  await Promise.all([
    Expense.updateMany(
      { familyId, createdBy: user.userId },
      { createdByName: DELETED_NAME },
    ),
    IncomeEntry.updateMany(
      { familyId, createdBy: user.userId },
      { createdByName: DELETED_NAME },
    ),
    AuditLog.updateMany(
      { familyId, actorId: user.userId },
      { actorName: DELETED_NAME },
    ),
  ]);

  await signOutCurrent();
  await deleteAuthUsers([user.userId]);
  await Member.deleteOne({ userId: user.userId });
  await removePhotos(hasPhoto(user.avatar) ? [user.userId] : []);
}
