import { waitUntil } from "@vercel/functions";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { mongoClient } from "@/lib/mongo-client";
import { sendEmail } from "@/lib/email";
import { expo } from "@better-auth/expo";

export const auth = betterAuth({
  database: mongodbAdapter(mongoClient.db()),
  session: {
    // Сесія перевіряється з cookie, без запиту в БД
    cookieCache: { enabled: true, maxAge: 5 * 60 },
  },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    resetPasswordTokenExpiresIn: 3600,
    sendResetPassword: async ({ user, url }) => {
      // Не блокуємо відповідь очікуванням SMTP/API
      waitUntil(
        sendEmail({
          to: user.email,
          subject: "Відновлення пароля — Family Budget",
          htmlContent: `
            <p>Ви запросили відновлення пароля в Family Budget.</p>
            <p><a href="${url}">Встановити новий пароль</a></p>
            <p>Посилання діє 1 годину. Якщо це були не ви, просто проігноруйте лист.</p>
          `,
        }),
      );
    },
  },

  rateLimit: {
    enabled: true,
    storage: "database",
    window: 60,
    max: 60,
    customRules: {
      "/sign-in/email": { window: 600, max: 10 },
      "/sign-up/email": { window: 3600, max: 5 },
      // Назва шляху залежить від версії, зайвий запис нічого не ламає
      "/request-password-reset": { window: 900, max: 3 },
      "/forget-password": { window: 900, max: 3 },
      "/reset-password": { window: 900, max: 5 },
    },
  },

  // Схема застосунку з app.json мобілки; exp:// для Expo Go плагін додає сам у dev
  trustedOrigins: ["familybudget://"],

  // expo() приймає сесію з мобілки, nextCookies має бути останнім у списку
  plugins: [expo(), nextCookies()],
});
