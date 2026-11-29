import { Schema, model, models, type Model } from "mongoose";

export type RateLimitDocument = {
  key: string;
  count: number;
  expiresAt: Date;
};

const rateLimitSchema = new Schema<RateLimitDocument>({
  key: { type: String, required: true, unique: true },
  count: { type: Number, required: true },
  expiresAt: { type: Date, required: true },
});

// MongoDB сам видаляє прострочені записи (TTL)
rateLimitSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const RateLimit =
  (models.RateLimit as Model<RateLimitDocument> | undefined) ??
  model<RateLimitDocument>("RateLimit", rateLimitSchema);
