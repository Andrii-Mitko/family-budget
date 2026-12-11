import "server-only";
import { Types } from "mongoose";
import { writeAudit } from "@/lib/audit";
import { connectDB } from "@/lib/db";
import { canManageSettings } from "@/lib/permissions";
import type { CurrentUser } from "@/lib/session";
import { Member } from "@/models/Member";

export type PendingMember = {
  id: string;
  displayName: string;
};

export type MemberDecision = "active" | "rejected";

export type MemberErrorCode = "forbidden" | "memberNotFound";

export type MemberResult =
  | { ok: true; id: string }
  | { ok: false; code: MemberErrorCode };

// Заявки в очікуванні; бачать лише ті, хто їх підтверджує
export async function getPendingMembers(
  user: CurrentUser,
): Promise<PendingMember[]> {
  if (!canManageSettings(user.role)) {
    return [];
  }

  await connectDB();

  const members = await Member.find({
    familyId: new Types.ObjectId(user.familyId),
    status: "pending",
  })
    .sort({ createdAt: 1 })
    .select("displayName")
    .lean();

  return members.map((member) => ({
    id: member._id.toString(),
    displayName: member.displayName,
  }));
}

// Прийняти або відхилити заявку; обробляємо лише ті, що ще в очікуванні
export async function reviewMember(
  user: CurrentUser,
  id: string,
  status: MemberDecision,
): Promise<MemberResult> {
  if (!canManageSettings(user.role)) {
    return { ok: false, code: "forbidden" };
  }

  await connectDB();

  const member = await Member.findOneAndUpdate(
    {
      _id: id,
      familyId: new Types.ObjectId(user.familyId),
      status: "pending",
    },
    { status, reviewedBy: user.userId },
  );

  if (!member) {
    return { ok: false, code: "memberNotFound" };
  }

  await writeAudit({
    actor: user,
    action: status === "active" ? "member.approve" : "member.reject",
    entity: "Member",
    entityId: id,
    details: { displayName: member.displayName },
  });

  return { ok: true, id };
}
