import { Schema, model, models, type Model, type Types } from "mongoose";
import {
  MEMBER_STATUSES,
  ROLES,
  type MemberStatus,
  type Role,
} from "@/lib/permissions";

export type MemberDocument = {
  familyId: Types.ObjectId;
  // id користувача в Better Auth
  userId: string;
  displayName: string;
  // "preset:cat" або URL фото в Cloudinary
  avatar: string | null;
  role: Role;
  status: MemberStatus;
  reviewedBy?: string;
};

const memberSchema = new Schema<MemberDocument>(
  {
    familyId: {
      type: Schema.Types.ObjectId,
      ref: "Family",
      required: true,
      index: true,
    },
    userId: { type: String, required: true, unique: true },
    displayName: { type: String, required: true, trim: true, maxlength: 50 },
    avatar: { type: String, default: null },
    role: { type: String, enum: ROLES, default: "member" },
    status: { type: String, enum: MEMBER_STATUSES, default: "pending" },
    reviewedBy: { type: String },
  },
  { timestamps: true },
);

export const Member =
  (models.Member as Model<MemberDocument> | undefined) ??
  model<MemberDocument>("Member", memberSchema);
