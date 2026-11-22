import { Schema, model, models, type Model, type Types } from "mongoose";

export type CategoryGroupDocument = {
  familyId: Types.ObjectId;
  name: string;
  icon?: string;
  isHidden: boolean;
  createdBy: string;
  updatedBy: string;
};

const categoryGroupSchema = new Schema<CategoryGroupDocument>(
  {
    familyId: { type: Schema.Types.ObjectId, ref: "Family", required: true },
    name: { type: String, required: true, trim: true, maxlength: 50 },
    icon: { type: String },
    isHidden: { type: Boolean, default: false },
    createdBy: { type: String, required: true },
    updatedBy: { type: String, required: true },
  },
  { timestamps: true },
);

categoryGroupSchema.index({ familyId: 1, name: 1 }, { unique: true });

export const CategoryGroup =
  (models.CategoryGroup as Model<CategoryGroupDocument> | undefined) ??
  model<CategoryGroupDocument>("CategoryGroup", categoryGroupSchema);
