import "server-only";
import { Types } from "mongoose";
import {
  deleteAccount,
  deleteMemberAccount,
  verifyPassword,
} from "@/lib/account";
import { writeAudit } from "@/lib/audit";
import { connectDB } from "@/lib/db";
import { canRemoveMember } from "@/lib/permissions";
import { isRateLimited, limits } from "@/lib/rate-limit";
import type { CurrentUser } from "@/lib/session";
import { Member } from "@/models/Member";

export type DeleteAccountErrorCode =
  "tooManyRequests" | "invalidPassword" | "unknown";

export type DeleteAccountResult =
  { ok: true } | { ok: false; code: DeleteAccountErrorCode };

// Видалення акаунта з підтвердженням паролем; власник видаляє всю сім'ю
export async function deleteOwnAccount(
  user: CurrentUser,
  password: string,
): Promise<DeleteAccountResult> {
  // Без ліміту пароль можна було б підбирати через цю дію
  if (await isRateLimited([limits.accountDelete, user.userId])) {
    return { ok: false, code: "tooManyRequests" };
  }

  try {
    if (!(await verifyPassword(user.userId, password))) {
      return { ok: false, code: "invalidPassword" };
    }

    await deleteAccount(user);

    return { ok: true };
  } catch (error) {
    console.error("Не вдалося видалити акаунт", error);

    return { ok: false, code: "unknown" };
  }
}

export type RemoveMemberErrorCode =
  DeleteAccountErrorCode | "memberNotFound" | "forbidden";

export type RemoveMemberResult =
  { ok: true } | { ok: false; code: RemoveMemberErrorCode };

// Видалити акаунт іншого учасника з підтвердженням паролем того, хто видаляє.
// Глава — будь-кого, крім себе; керуючий — лише членів сім’ї
export async function removeFamilyMember(
  actor: CurrentUser,
  memberId: string,
  password: string,
): Promise<RemoveMemberResult> {
  if (await isRateLimited([limits.memberRemove, actor.userId])) {
    return { ok: false, code: "tooManyRequests" };
  }

  await connectDB();

  const member = await Member.findOne({
    _id: memberId,
    familyId: new Types.ObjectId(actor.familyId),
  })
    .select("userId role avatar displayName")
    .lean();

  // Свій акаунт видаляється окремо, разом із попередженнями для власника
  if (!member || member.userId === actor.userId) {
    return { ok: false, code: "memberNotFound" };
  }

  if (!canRemoveMember(actor.role, member.role)) {
    return { ok: false, code: "forbidden" };
  }

  try {
    if (!(await verifyPassword(actor.userId, password))) {
      return { ok: false, code: "invalidPassword" };
    }

    await deleteMemberAccount(actor.familyId, member);

    await writeAudit({
      actor,
      action: "member.remove",
      entity: "Member",
      entityId: memberId,
      details: { name: member.displayName, role: member.role },
    });

    return { ok: true };
  } catch (error) {
    console.error("Не вдалося видалити учасника", error);

    return { ok: false, code: "unknown" };
  }
}
