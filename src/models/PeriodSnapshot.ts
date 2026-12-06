import { Schema, model, models, type Model, type Types } from "mongoose";

export type SnapshotItem = {
  budgetItemId: Types.ObjectId;
  type: "income" | "fixed";
  title: string;
  amount: number;
};

export type PeriodSnapshotDocument = {
  familyId: Types.ObjectId;
  // Межі періоду YYYY-MM-DD
  from: string;
  to: string;
  items: SnapshotItem[];
  // Залишок періоду вже перенесено в наступний; повторно не переносимо
  carriedOver?: boolean;
};

const snapshotItemSchema = new Schema<SnapshotItem>(
  {
    budgetItemId: { type: Schema.Types.ObjectId, required: true },
    type: { type: String, enum: ["income", "fixed"], required: true },
    title: { type: String, required: true },
    amount: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);

const periodSnapshotSchema = new Schema<PeriodSnapshotDocument>(
  {
    familyId: { type: Schema.Types.ObjectId, ref: "Family", required: true },
    from: { type: String, required: true },
    to: { type: String, required: true },
    items: { type: [snapshotItemSchema], default: [] },
    carriedOver: { type: Boolean, default: false },
  },
  { timestamps: true },
);

// Один знімок на період сім’ї, захист від дублів
periodSnapshotSchema.index({ familyId: 1, from: 1 }, { unique: true });

export const PeriodSnapshot =
  (models.PeriodSnapshot as Model<PeriodSnapshotDocument> | undefined) ??
  model<PeriodSnapshotDocument>("PeriodSnapshot", periodSnapshotSchema);
