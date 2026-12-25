import { Schema, model, models, type Model, type Types } from "mongoose";

export type BudgetItemDocument = {
  familyId: Types.ObjectId;
  type: "income" | "fixed";
  title: string;
  amount: number;
  // Число місяця (1–31); немає — дату вимкнено
  day?: number;
  // Нагадування о 12:00 цього дня
  remindApp?: boolean;
  remindEmail?: boolean;
  // Мова листа: у розкладу немає ані cookie, ані Accept-Language
  remindLocale?: string;
  // YYYY-MM-DD, коли надіслано останній лист; захист від дублів
  remindedOn?: string;
  // YYYY-MM, за який статтю позначено сплаченою
  paidMonth?: string;
  createdBy: string;
  updatedBy: string;
  // Додає Mongoose через timestamps
  createdAt?: Date;
};

const budgetItemSchema = new Schema<BudgetItemDocument>(
  {
    familyId: { type: Schema.Types.ObjectId, ref: "Family", required: true },
    type: { type: String, enum: ["income", "fixed"], required: true },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    amount: { type: Number, required: true, min: 0 },
    day: { type: Number, min: 1, max: 31 },
    remindApp: { type: Boolean },
    remindEmail: { type: Boolean },
    remindLocale: { type: String },
    remindedOn: { type: String },
    paidMonth: { type: String },
    createdBy: { type: String, required: true },
    updatedBy: { type: String, required: true },
  },
  { timestamps: true },
);

budgetItemSchema.index({ familyId: 1, type: 1 });
// Щоденний розклад шукає статті всіх сімей за числом
budgetItemSchema.index({ remindEmail: 1, day: 1 });

export const BudgetItem =
  (models.BudgetItem as Model<BudgetItemDocument> | undefined) ??
  model<BudgetItemDocument>("BudgetItem", budgetItemSchema);
