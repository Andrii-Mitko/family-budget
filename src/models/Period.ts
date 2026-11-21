import { Schema, model, models, type Model } from "mongoose";

export type PeriodDocument = {
  startDate: string;
  endDate: string;
  isActive: boolean;
};

const periodSchema = new Schema<PeriodDocument>(
  {
    startDate: { type: String, required: true },
    endDate: { type: String, required: true },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true },
);

export const Period =
  (models.Period as Model<PeriodDocument> | undefined) ??
  model<PeriodDocument>("Period", periodSchema);
