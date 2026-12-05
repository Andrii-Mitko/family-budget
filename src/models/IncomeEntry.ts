import { Schema, model, models, type Model, type Types } from "mongoose";

export type IncomeEntryDocument = {
  familyId: Types.ObjectId;
  title: string;
  amount: number;
  // YYYY-MM-DD
  date: string;
  createdBy: string;
  // Ім’я автора зберігаємо одразу, щоб не робити join для списку
  createdByName: string;
  updatedBy: string;
};

const incomeEntrySchema = new Schema<IncomeEntryDocument>(
  {
    familyId: { type: Schema.Types.ObjectId, ref: "Family", required: true },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    amount: { type: Number, required: true, min: 0 },
    date: { type: String, required: true },
    createdBy: { type: String, required: true },
    createdByName: { type: String, required: true },
    updatedBy: { type: String, required: true },
  },
  { timestamps: true },
);

incomeEntrySchema.index({ familyId: 1, date: 1 });
// Для підказок назв при введенні
incomeEntrySchema.index({ familyId: 1, title: 1 });

export const IncomeEntry =
  (models.IncomeEntry as Model<IncomeEntryDocument> | undefined) ??
  model<IncomeEntryDocument>("IncomeEntry", incomeEntrySchema);
