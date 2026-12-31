import { Schema, model, models, type Model, type Types } from "mongoose";
import { COMMENT_MAX_LENGTH } from "@/lib/comment";

export type IncomeEntryDocument = {
  familyId: Types.ObjectId;
  title: string;
  // Від'ємна сума можлива лише для переносу перевитрати
  amount: number;
  // YYYY-MM-DD
  date: string;
  comment?: string;
  createdBy: string;
  // Ім’я автора зберігаємо одразу, щоб не робити join для списку
  createdByName: string;
  updatedBy: string;
  // Початок закритого періоду, з якого перенесено залишок; лише для системних записів
  carryoverFrom?: string;
  // Номер запиту з форми додавання; у старих записів його немає
  requestId?: string;
};

const incomeEntrySchema = new Schema<IncomeEntryDocument>(
  {
    familyId: { type: Schema.Types.ObjectId, ref: "Family", required: true },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    amount: { type: Number, required: true },
    date: { type: String, required: true },
    comment: { type: String, trim: true, maxlength: COMMENT_MAX_LENGTH },
    createdBy: { type: String, required: true },
    createdByName: { type: String, required: true },
    updatedBy: { type: String, required: true },
    carryoverFrom: { type: String },
    requestId: { type: String },
  },
  { timestamps: true },
);

incomeEntrySchema.index({ familyId: 1, date: 1 });
// Для підказок назв при введенні
incomeEntrySchema.index({ familyId: 1, title: 1 });
// Один перенос на період: повторний виклик closePastPeriods не створить дубль
incomeEntrySchema.index(
  { familyId: 1, carryoverFrom: 1 },
  {
    unique: true,
    partialFilterExpression: { carryoverFrom: { $exists: true } },
  },
);
// Повтор того самого запиту не створить другого запису
incomeEntrySchema.index(
  { familyId: 1, requestId: 1 },
  {
    unique: true,
    partialFilterExpression: { requestId: { $exists: true } },
  },
);

export const IncomeEntry =
  (models.IncomeEntry as Model<IncomeEntryDocument> | undefined) ??
  model<IncomeEntryDocument>("IncomeEntry", incomeEntrySchema);
