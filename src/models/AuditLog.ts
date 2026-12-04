import { Schema, model, models, type Model, type Types } from "mongoose";

export type AuditLogDocument = {
  familyId: Types.ObjectId;
  actorId: string;
  actorName: string;
  action: string;
  entity: string;
  entityId?: string;
  details?: Record<string, unknown>;
};

const auditLogSchema = new Schema<AuditLogDocument>(
  {
    familyId: { type: Schema.Types.ObjectId, ref: "Family", required: true },
    actorId: { type: String, required: true },
    actorName: { type: String, required: true },
    action: { type: String, required: true },
    entity: { type: String, required: true },
    entityId: { type: String },
    details: { type: Schema.Types.Mixed },
  },
  // createdAt = коли виконано дію
  { timestamps: { createdAt: true, updatedAt: false } },
);

auditLogSchema.index(
  { createdAt: 1 },
  { expireAfterSeconds: 60 * 60 * 24 * 365 },
);

export const AuditLog =
  (models.AuditLog as Model<AuditLogDocument> | undefined) ??
  model<AuditLogDocument>("AuditLog", auditLogSchema);
