import { Schema, model, models, type Model } from "mongoose";

export type FamilyDocument = {
  name: string;
  // Нормалізована назва (нижній регістр) для унікальності й пошуку
  nameKey: string;
};

const familySchema = new Schema<FamilyDocument>(
  {
    name: { type: String, required: true, trim: true, maxlength: 50 },
    nameKey: { type: String, required: true, unique: true },
  },
  { timestamps: true },
);

export const Family =
  (models.Family as Model<FamilyDocument> | undefined) ??
  model<FamilyDocument>("Family", familySchema);
