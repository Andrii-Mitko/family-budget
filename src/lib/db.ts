import mongoose from "mongoose";
import { ensureMongoConnected, mongoClient } from "@/lib/mongo-client";

type MongooseCache = {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
};

const globalForMongoose = globalThis as typeof globalThis & {
  mongoose?: MongooseCache;
};

const cache = (globalForMongoose.mongoose ??= { conn: null, promise: null });

export async function connectDB(): Promise<typeof mongoose> {
  // Навіть із кешем: клієнт міг бути закритий драйвером після збою Atlas
  await ensureMongoConnected();

  if (cache.conn) {
    return cache.conn;
  }

  // Mongoose використовує той самий клієнт, що й better-auth
  cache.promise ??= mongoClient.connect().then(() => {
    mongoose.connection.setClient(mongoClient);
    return mongoose;
  });

  try {
    cache.conn = await cache.promise;
  } catch (error) {
    // Невдале підключення не кешуємо
    cache.promise = null;
    throw error;
  }

  return cache.conn;
}
