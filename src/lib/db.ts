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

// Кеш у globalThis, щоб у dev-режимі (HMR) не створювати нові підключення
const cache = (globalForMongoose.mongoose ??= { conn: null, promise: null });

export async function connectDB(): Promise<typeof mongoose> {
  if (cache.conn) {
    return cache.conn;
  }

  cache.promise ??= mongoose.connect(MONGODB_URI);
  cache.conn = await cache.promise;

  return cache.conn;
}
