import { Schema, model, models, type Model } from "mongoose";

export type CategoryDocument = {
  name: string;
  isHidden: boolean;
};

const categorySchema = new Schema<CategoryDocument>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 50,
      unique: true,
    },
    isHidden: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export const Category =
  (models.Category as Model<CategoryDocument> | undefined) ??
  model<CategoryDocument>("Category", categorySchema);
