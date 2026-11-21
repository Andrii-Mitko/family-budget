import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import type { CurrentUser } from "@/lib/session";
import { AuditLog } from "@/models/AuditLog";

type AuditParams = {
  actor: CurrentUser;
  action: string;
  entity: string;
  entityId?: string;
  details?: Record<string, unknown>;
};

export async function writeAudit({
  actor,
  action,
  entity,
  entityId,
  details,
}: AuditParams): Promise<void> {
  await connectDB();

  await AuditLog.create({
    familyId: new Types.ObjectId(actor.familyId),
    actorId: actor.userId,
    actorName: actor.displayName,
    action,
    entity,
    entityId,
    details,
  });
}
