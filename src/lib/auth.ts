import { attachDatabasePool, waitUntil } from "@vercel/functions";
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
    maxIdleTimeMS: 5000,
    serverSelectionTimeoutMS: 10_000,
    connectTimeoutMS: 10_000,
  });

  attachDatabasePool(mongoClient);

  return mongoClient;
}

const client = (globalForMongo.mongoClient ??= createClient());

export const auth = betterAuth({
  database: mongodbAdapter(client.db()),

  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 72,

    // Термін дії посилання — 30 хвилин
    resetPasswordTokenExpiresIn: 30 * 60,

    // Після зміни пароля завершуємо інші активні сесії
    revokeSessionsOnPasswordReset: true,

    sendResetPassword: async ({ user, url }) => {
      const safeUrl = url.replace(/&/g, "&amp;").replace(/"/g, "&quot;");

      await sendEmail({
        to: user.email,
        subject: "Відновлення пароля — Family Budget",
        htmlContent: `
          <div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px;">
            <h2 style="color: #975052;">Family Budget</h2>

            <h3>Відновлення пароля</h3>

            <p>
              Ми отримали запит на відновлення пароля
              вашого акаунта.
            </p>

            <p>
              Натисніть кнопку нижче, щоб встановити новий пароль.
            </p>

            <a
              href="${safeUrl}"
              style="
                display: inline-block;
                padding: 12px 24px;
                color: #ffffff;
                background-color: #975052;
                border-radius: 8px;
                text-decoration: none;
                font-weight: bold;
              "
            >
              Відновити пароль
            </a>

            <p>
              Посилання дійсне протягом 30 хвилин.
            </p>

            <p style="color: #777777; font-size: 13px;">
              Якщо ви не запитували відновлення пароля,
              просто проігноруйте цей лист.
            </p>
          </div>
        `,
      }).catch((error: unknown) => {
        console.error("Не вдалося надіслати лист відновлення:", error);
      });
    },
  },

  // Фонове надсилання листів на Vercel
  advanced: {
    backgroundTasks: {
      handler: (promise) => waitUntil(promise),
    },
  },

  // nextCookies має бути останнім у списку
  plugins: [nextCookies()],
});
