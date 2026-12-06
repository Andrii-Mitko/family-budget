import { Schema, model, models, type Model, type Types } from "mongoose";

// Підрозділ: лише групує категорії всередині розділу, витрата завжди в категорії
export type CategorySubgroupDocument = {
  familyId: Types.ObjectId;
  groupId: Types.ObjectId;
  name: string;
  isHidden: boolean;
  createdBy: string;
  updatedBy: string;
};

const categorySubgroupSchema = new Schema<CategorySubgroupDocument>(
  {
    familyId: { type: Schema.Types.ObjectId, ref: "Family", required: true },
    groupId: {
      type: Schema.Types.ObjectId,
      ref: "CategoryGroup",
      required: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 50 },
    isHidden: { type: Boolean, default: false },
    createdBy: { type: String, required: true },
    updatedBy: { type: String, required: true },
  },
  { timestamps: true },
);

// Назва унікальна в межах розділу: «Інше» може бути в кількох розділах
categorySubgroupSchema.index(
  { familyId: 1, groupId: 1, name: 1 },
  { unique: true },
);

export const CategorySubgroup =
  (models.CategorySubgroup as Model<CategorySubgroupDocument> | undefined) ??
  model<CategorySubgroupDocument>("CategorySubgroup", categorySubgroupSchema);
