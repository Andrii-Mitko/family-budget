import { attachDatabasePool } from "@vercel/functions";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { MongoClient } from "mongodb";
import { sendEmail } from "@/lib/email";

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
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    // Посилання для скидання діє 1 годину
    resetPasswordTokenExpiresIn: 3600,
    sendResetPassword: async ({ user, url }) => {
      await sendEmail({
        to: user.email,
        subject: "Відновлення пароля — Family Budget",
        htmlContent: `
          <p>Ви запросили відновлення пароля в Family Budget.</p>
          <p><a href="${url}">Встановити новий пароль</a></p>
          <p>Посилання діє 1 годину. Якщо це були не ви, просто проігноруйте лист.</p>
        `,
      });
    },
  },
  // nextCookies має бути останнім у списку
  plugins: [nextCookies()],
});
