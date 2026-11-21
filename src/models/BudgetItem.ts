import { Schema, model, models, type Model, type Types } from "mongoose";

// Один документ для доходів (income) і постійних витрат (fixed)
export type BudgetItemDocument = {
  familyId: Types.ObjectId;
  periodId: Types.ObjectId;
  type: "income" | "fixed";
  title: string;
  amount: number;
  createdBy: string;
  updatedBy: string;
};

const budgetItemSchema = new Schema<BudgetItemDocument>(
  {
    familyId: { type: Schema.Types.ObjectId, ref: "Family", required: true },
    periodId: { type: Schema.Types.ObjectId, ref: "Period", required: true },
    type: { type: String, enum: ["income", "fixed"], required: true },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    amount: { type: Number, required: true, min: 0 },
    createdBy: { type: String, required: true },
    updatedBy: { type: String, required: true },
  },
  { timestamps: true },
);

budgetItemSchema.index({ familyId: 1, periodId: 1 });

export const BudgetItem =
  (models.BudgetItem as Model<BudgetItemDocument> | undefined) ??
  model<BudgetItemDocument>("BudgetItem", budgetItemSchema);
