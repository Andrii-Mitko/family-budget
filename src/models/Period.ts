import { Schema, model, models, type Model, type Types } from "mongoose";

export type PeriodDocument = {
  familyId: Types.ObjectId;
  startDate: string;
  endDate: string;
  isActive: boolean;
  createdBy: string;
  updatedBy: string;
};

const periodSchema = new Schema<PeriodDocument>(
  {
    familyId: { type: Schema.Types.ObjectId, ref: "Family", required: true },
    startDate: { type: String, required: true },
    endDate: { type: String, required: true },
    isActive: { type: Boolean, default: true },
    createdBy: { type: String, required: true },
    updatedBy: { type: String, required: true },
  },
  { timestamps: true },
);

// Лише один активний період на сім’ю
periodSchema.index(
  { familyId: 1 },
  { unique: true, partialFilterExpression: { isActive: true } },
);

export const Period =
  (models.Period as Model<PeriodDocument> | undefined) ??
  model<PeriodDocument>("Period", periodSchema);
