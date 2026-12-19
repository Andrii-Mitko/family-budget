import "server-only";
import type { Types } from "mongoose";
import { auth } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { seedDefaultCategories } from "@/lib/default-categories";
import { createFamily } from "@/lib/family";
import { getClientIp, isRateLimited, limits } from "@/lib/rate-limit";
import type { MemberStatus } from "@/lib/permissions";
import type { RegisterInput } from "@/lib/validations/auth";
import { Family } from "@/models/Family";
import { Member } from "@/models/Member";

export type RegisterErrorCode =
  | "tooManyRequests"
  | "invalidInviteCode"
  | "signUpFailed"
  | "unknown";

export type RegisterResult =
  | {
      ok: true;
      userId: string;
      status: MemberStatus;
    }
  | { ok: false; code: RegisterErrorCode };

// Шукає сім'ю за кодом або створює нову
async function resolveFamily(
  data: RegisterInput,
): Promise<Types.ObjectId | null> {
  if (data.mode === "create") {
    return (await createFamily(data.familyName))._id;
  }

  const family = await Family.findOne({ inviteCode: data.inviteCode })
    .select("_id")
    .lean();

  return family?._id ?? null;
}

// Прибирає наслідки невдалої реєстрації, щоб не лишати "сиріт" у базі
async function rollback(
  data: RegisterInput,
  familyId: Types.ObjectId,
  userId?: string,
): Promise<void> {
  if (userId) {
    const ctx = await auth.$context;
    await ctx.internalAdapter.deleteUserSessions(userId).catch(() => undefined);
    await ctx.internalAdapter.deleteAccounts(userId).catch(() => undefined);
    await ctx.internalAdapter.deleteUser(userId).catch(() => undefined);
  }

  if (data.mode === "create") {
    await Family.deleteOne({ _id: familyId }).catch(() => undefined);
  }
}

export async function registerUser(
  data: RegisterInput,
): Promise<RegisterResult> {
  if (await isRateLimited([limits.register, await getClientIp()])) {
    return { ok: false, code: "tooManyRequests" };
  }

  await connectDB();

  const familyId = await resolveFamily(data);

  if (!familyId) {
    return { ok: false, code: "invalidInviteCode" };
  }

  let userId: string;

  // Сесії тут немає: людина входить після посилання з листа
  try {
    const result = await auth.api.signUpEmail({
      body: {
        name: data.displayName,
        email: data.email,
        password: data.password,
      },
    });

    // На зайняту пошту Better Auth відповідає вигаданим користувачем без
    // помилки, щоб не підказувати, чи є такий акаунт. Перевіряємо в базі
    const context = await auth.$context;
    const created = await context.internalAdapter.findUserById(result.user.id);

    if (!created) {
      throw new Error("Пошта вже зайнята");
    }

    userId = result.user.id;
  } catch {
    await rollback(data, familyId);

    return { ok: false, code: "signUpFailed" };
  }

  // Засновник одразу активний, інші чекають підтвердження керуючого
  const status: MemberStatus = data.mode === "create" ? "active" : "pending";

  try {
    await Member.create({
      familyId,
      userId,
      displayName: data.displayName,
      role: data.mode === "create" ? "owner" : "member",
      status,
    });
  } catch (error) {
    // Без Member користувач не зможе увійти, тому видаляємо акаунт повністю
    console.error("Не вдалося створити учасника сім’ї", error);
    await rollback(data, familyId, userId);

    return { ok: false, code: "unknown" };
  }

  if (data.mode === "create") {
    try {
      await seedDefaultCategories(familyId, userId);
    } catch (error) {
      // Акаунт уже створено, категорії можна додати вручну
      console.error("Не вдалося створити категорії за замовчуванням", error);
    }
  }

  return { ok: true, userId, status };
}
