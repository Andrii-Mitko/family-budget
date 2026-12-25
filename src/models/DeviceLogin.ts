import { Schema, model, models, type Model } from "mongoose";

// Ключ пристрою для входу за відбитком у застосунку. Сам ключ лежить лише
// на телефоні, тут — його хеш, тож із бази увійти не вийде
export type DeviceLoginDocument = {
  tokenHash: string;
  userId: string;
  expiresAt: Date;
};

const deviceLoginSchema = new Schema<DeviceLoginDocument>(
  {
    tokenHash: { type: String, required: true, unique: true },
    userId: { type: String, required: true, index: true },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true },
);

// MongoDB сам видаляє прострочені ключі (TTL)
deviceLoginSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const DeviceLogin =
  (models.DeviceLogin as Model<DeviceLoginDocument> | undefined) ??
  model<DeviceLoginDocument>("DeviceLogin", deviceLoginSchema);
