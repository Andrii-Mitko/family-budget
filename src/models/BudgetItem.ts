import { Schema, model, models, type Model, type Types } from "mongoose";

// Постійні доходи (income) і постійні витрати (fixed) сім’ї
export type BudgetItemDocument = {
  familyId: Types.ObjectId;
  type: "income" | "fixed";
  title: string;
  amount: number;
  createdBy: string;
  updatedBy: string;
};

const budgetItemSchema = new Schema<BudgetItemDocument>(
  {
    familyId: { type: Schema.Types.ObjectId, ref: "Family", required: true },
    type: { type: String, enum: ["income", "fixed"], required: true },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    amount: { type: Number, required: true, min: 0 },
    createdBy: { type: String, required: true },
    updatedBy: { type: String, required: true },
  },
  { timestamps: true },
);

budgetItemSchema.index({ familyId: 1, type: 1 });

export const BudgetItem =
  (models.BudgetItem as Model<BudgetItemDocument> | undefined) ??
  model<BudgetItemDocument>("BudgetItem", budgetItemSchema);
