import { Schema, model, models, type Model, type Types } from "mongoose";

export type CategoryDocument = {
  familyId: Types.ObjectId;
  groupId: Types.ObjectId;
  // null: категорія лежить прямо в розділі
  subgroupId: Types.ObjectId | null;
  name: string;
  isHidden: boolean;
  createdBy: string;
  updatedBy: string;
};

const categorySchema = new Schema<CategoryDocument>(
  {
    familyId: { type: Schema.Types.ObjectId, ref: "Family", required: true },
    groupId: {
      type: Schema.Types.ObjectId,
      ref: "CategoryGroup",
      required: true,
      index: true,
    },
    subgroupId: {
      type: Schema.Types.ObjectId,
      ref: "CategorySubgroup",
      default: null,
    },
    name: { type: String, required: true, trim: true, maxlength: 50 },
    isHidden: { type: Boolean, default: false },
    createdBy: { type: String, required: true },
    updatedBy: { type: String, required: true },
  },
  { timestamps: true },
);

// Назва унікальна в межах сім’ї
categorySchema.index({ familyId: 1, name: 1 }, { unique: true });
// Для перенесення категорій у розділ при видаленні підрозділу
categorySchema.index({ familyId: 1, subgroupId: 1 });

export const Category =
  (models.Category as Model<CategoryDocument> | undefined) ??
  model<CategoryDocument>("Category", categorySchema);
