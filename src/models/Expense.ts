import { Schema, model, models, type Model, type Types } from "mongoose";

export type ExpenseDocument = {
  familyId: Types.ObjectId;
  periodId: Types.ObjectId;
  categoryId: Types.ObjectId;
  amount: number;
  date: string;
  createdBy: string;
  // Ім’я автора зберігаємо одразу, щоб не робити join для списку
  createdByName: string;
  updatedBy: string;
};

const expenseSchema = new Schema<ExpenseDocument>(
  {
    familyId: { type: Schema.Types.ObjectId, ref: "Family", required: true },
    periodId: { type: Schema.Types.ObjectId, ref: "Period", required: true },
    categoryId: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },
    amount: { type: Number, required: true, min: 0 },
    date: { type: String, required: true },
    createdBy: { type: String, required: true },
    createdByName: { type: String, required: true },
    updatedBy: { type: String, required: true },
  },
  // createdAt = коли внесено
  { timestamps: true },
);

expenseSchema.index({ familyId: 1, periodId: 1, date: 1 });
expenseSchema.index({ familyId: 1, categoryId: 1 });

export const Expense =
  (models.Expense as Model<ExpenseDocument> | undefined) ??
  model<ExpenseDocument>("Expense", expenseSchema);
