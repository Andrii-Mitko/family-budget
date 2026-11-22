import { attachDatabasePool } from "@vercel/functions";
import mongoose from "mongoose";

const uri = process.env.MONGODB_URI;

if (!uri) {
  throw new Error("Не задано MONGODB_URI у .env.local");
}

// Після перевірки тип звужено до string
const MONGODB_URI: string = uri;

type MongooseCache = {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
};

const globalForMongoose = globalThis as typeof globalThis & {
  mongoose?: MongooseCache;
};

const cache = (globalForMongoose.mongoose ??= { conn: null, promise: null });

export async function connectDB(): Promise<typeof mongoose> {
  if (cache.conn) {
    return cache.conn;
  }

  cache.promise ??= mongoose
    .connect(MONGODB_URI, {
      maxIdleTimeMS: 5000,
      serverSelectionTimeoutMS: 10_000,
      connectTimeoutMS: 10_000,
      bufferCommands: false,
    })
    .then((instance) => {
      attachDatabasePool(instance.connection.getClient());
      return instance;
    });

  try {
    cache.conn = await cache.promise;
  } catch (error) {
    // Невдале підключення не кешуємо, інакше екземпляр залишиться зламаним
    cache.promise = null;
    throw error;
  }

  return cache.conn;
}
