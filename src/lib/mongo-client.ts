import { attachDatabasePool } from "@vercel/functions";
import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;

if (!uri) {
  throw new Error("Не задано MONGODB_URI у .env.local");
}

const mongoUri: string = uri;

const globalForMongo = globalThis as typeof globalThis & {
  mongoClient?: MongoClient;
};

function createClient(): MongoClient {
  const client = new MongoClient(mongoUri, {
    // Закриває неактивні з’єднання до «заморожування» функції на Vercel
    maxIdleTimeMS: 5000,
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 10_000,
    connectTimeoutMS: 10_000,
  });

  attachDatabasePool(client);

  return client;
}

export const mongoClient = (globalForMongo.mongoClient ??= createClient());
