import { Schema, model, models, type Model } from "mongoose";

export type FamilyDocument = {
  name: string;
  // Нормалізована назва (нижній регістр) для унікальності й пошуку
  nameKey: string;
  // День початку періоду: 1 = календарний місяць, 24 = з 24-го по 23-є
  periodStartDay: number;
};

const familySchema = new Schema<FamilyDocument>(
  {
    name: { type: String, required: true, trim: true, maxlength: 50 },
    nameKey: { type: String, required: true, unique: true },
    periodStartDay: { type: Number, default: 1, min: 1, max: 28 },
  },
  { timestamps: true },
);

export const Family =
  (models.Family as Model<FamilyDocument> | undefined) ??
  model<FamilyDocument>("Family", familySchema);
