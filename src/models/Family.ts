import { Schema, model, models, type Model } from "mongoose";

export type FamilyDocument = {
  // Назва може повторюватись у різних сімей
  name: string;
  // Код для приєднання, унікальний між сім’ями
  inviteCode?: string;
  // День початку періоду: 1 = календарний місяць, 24 = з 24-го по 23-є
  periodStartDay: number;
  // Змінюється в кожній дії, що йде по черзі; див. lib/family-lock
  lockRevision?: number;
};

const familySchema = new Schema<FamilyDocument>(
  {
    name: { type: String, required: true, trim: true, maxlength: 50 },
    inviteCode: { type: String, unique: true, sparse: true },
    periodStartDay: { type: Number, default: 1, min: 1, max: 28 },
    lockRevision: { type: Number },
  },
  { timestamps: true },
);

export const Family =
  (models.Family as Model<FamilyDocument> | undefined) ??
  model<FamilyDocument>("Family", familySchema);
