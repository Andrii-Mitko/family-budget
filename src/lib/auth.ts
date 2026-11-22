import { attachDatabasePool } from "@vercel/functions";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { username } from "better-auth/plugins";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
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
  const mongoClient = new MongoClient(mongoUri, {
    // Закриває неактивні з’єднання до «заморожування» функції на Vercel
    maxIdleTimeMS: 5000,
    serverSelectionTimeoutMS: 10_000,
    connectTimeoutMS: 10_000,
  });

  attachDatabasePool(mongoClient);

  return mongoClient;
}

// Клієнт кешується, щоб не створювати нові підключення на кожен запит
const client = (globalForMongo.mongoClient ??= createClient());

export const auth = betterAuth({
  database: mongodbAdapter(client.db()),
  emailAndPassword: { enabled: true, minPasswordLength: 8 },
  // nextCookies має бути останнім у списку
  plugins: [username(), nextCookies()],
});
