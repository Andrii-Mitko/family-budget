import { Schema, model, models, type Model, type Types } from "mongoose";

// Один документ для доходів (income) і постійних витрат (fixed)
export type BudgetItemDocument = {
  periodId: Types.ObjectId;
  type: "income" | "fixed";
  title: string;
  amount: number;
};

const budgetItemSchema = new Schema<BudgetItemDocument>(
  {
    periodId: {
      type: Schema.Types.ObjectId,
      ref: "Period",
      required: true,
      index: true,
    },
    type: { type: String, enum: ["income", "fixed"], required: true },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    amount: { type: Number, required: true, min: 0 },
  },
  { timestamps: true },
);

export const BudgetItem =
  (models.BudgetItem as Model<BudgetItemDocument> | undefined) ??
  model<BudgetItemDocument>("BudgetItem", budgetItemSchema);
