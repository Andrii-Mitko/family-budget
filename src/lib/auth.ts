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

// Клієнт кешується, щоб HMR не створював нові підключення
const client = (globalForMongo.mongoClient ??= new MongoClient(mongoUri));

export const auth = betterAuth({
  database: mongodbAdapter(client.db()),
  emailAndPassword: { enabled: true, minPasswordLength: 8 },
  // nextCookies має бути останнім у списку
  plugins: [username(), nextCookies()],
});
