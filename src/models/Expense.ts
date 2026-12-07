import { Schema, model, models, type Model, type Types } from "mongoose";
import { COMMENT_MAX_LENGTH } from "@/lib/comment";

export type ExpenseDocument = {
  familyId: Types.ObjectId;
  categoryId: Types.ObjectId;
  amount: number;
  // YYYY-MM-DD
  date: string;
  // Необов’язковий коментар, наприклад «подарунок мамі»
  comment?: string;
  createdBy: string;
  // Ім’я автора зберігаємо одразу, щоб не робити join для списку
  createdByName: string;
  updatedBy: string;
};

const expenseSchema = new Schema<ExpenseDocument>(
  {
    familyId: { type: Schema.Types.ObjectId, ref: "Family", required: true },
    categoryId: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },
    amount: { type: Number, required: true, min: 0 },
    date: { type: String, required: true },
    comment: { type: String, trim: true, maxlength: COMMENT_MAX_LENGTH },
    createdBy: { type: String, required: true },
    createdByName: { type: String, required: true },
    updatedBy: { type: String, required: true },
  },
  // createdAt = коли внесено
  { timestamps: true },
);

expenseSchema.index({ familyId: 1, date: 1 });
expenseSchema.index({ familyId: 1, categoryId: 1, date: 1 });

export const Expense =
  (models.Expense as Model<ExpenseDocument> | undefined) ??
  model<ExpenseDocument>("Expense", expenseSchema);
