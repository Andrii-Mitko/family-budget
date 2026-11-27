import { waitUntil } from "@vercel/functions";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { mongoClient } from "@/lib/mongo-client";
import { sendEmail } from "@/lib/email";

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
  // nextCookies має бути останнім у списку
  plugins: [nextCookies()],
});
