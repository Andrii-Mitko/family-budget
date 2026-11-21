import { Schema, model, models, type Model, type Types } from "mongoose";

export type ExpenseDocument = {
  periodId: Types.ObjectId;
  categoryId: Types.ObjectId;
  amount: number;
  date: string;
  createdBy: string;
};

const expenseSchema = new Schema<ExpenseDocument>(
  {
    periodId: { type: Schema.Types.ObjectId, ref: "Period", required: true },
    categoryId: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      required: true,
      index: true,
    },
    amount: { type: Number, required: true, min: 0 },
    date: { type: String, required: true },
    createdBy: { type: String, required: true },
  },
  // createdAt = «коли ввели»
  { timestamps: true },
);

expenseSchema.index({ periodId: 1, date: 1 });

export const Expense =
  (models.Expense as Model<ExpenseDocument> | undefined) ??
  model<ExpenseDocument>("Expense", expenseSchema);
