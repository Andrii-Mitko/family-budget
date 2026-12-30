import { waitUntil } from "@vercel/functions";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { deviceLogin, revokeDeviceLogins } from "@/lib/device-login";
import {
  clearAttemptsAfterSignIn,
  clearSignInAttempts,
  guardPasswords,
} from "@/lib/password-guard";
import { mongoClient } from "@/lib/mongo-client";
import { sendEmail } from "@/lib/email";
import { expo } from "@better-auth/expo";
import { getTranslations } from "next-intl/server";
import { defaultLocale } from "@/i18n/config";

// Лист мовою сайту з cookie; поза запитом сайту (наприклад, з API) — українською
async function getEmailTranslator() {
  try {
    return await getTranslations("emails");
  } catch {
    return getTranslations({ locale: defaultLocale, namespace: "emails" });
  }
}

export const auth = betterAuth({
  database: mongodbAdapter(mongoClient.db()),
  session: {
    // Сесія перевіряється з cookie, без запиту в БД
    cookieCache: { enabled: true, maxAge: 5 * 60 },
  },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    // Без підтвердженої пошти не увійти: так ніхто не займе чужу адресу
    requireEmailVerification: true,
    // Новий пароль завершує всі старі сесії, зокрема на загубленому телефоні
    revokeSessionsOnPasswordReset: true,
    // Разом із сесіями зникають і ключі для входу за відбитком. Лічильник спроб
    // теж скидається: так власник увійде, навіть якщо його вичерпав хтось інший
    onPasswordReset: async ({ user }) => {
      await Promise.all([
        revokeDeviceLogins([user.id]),
        clearSignInAttempts(user.email),
      ]);
    },
    resetPasswordTokenExpiresIn: 3600,
    sendResetPassword: async ({ user, url }) => {
      const t = await getEmailTranslator();

      // Не блокуємо відповідь очікуванням SMTP/API
      waitUntil(
        sendEmail({
          to: user.email,
          subject: t("resetSubject"),
          htmlContent: `
            <p>${t("resetIntro")}</p>
            <p><a href="${url}">${t("resetLink")}</a></p>
            <p>${t("resetNote")}</p>
          `,
        }),
      );
    },
  },

  emailVerification: {
    sendOnSignUp: true,
    // Спроба входу без підтвердження надсилає лист ще раз
    sendOnSignIn: true,
    autoSignInAfterVerification: true,
    expiresIn: 24 * 60 * 60,
    sendVerificationEmail: async ({ user, url }) => {
      const t = await getEmailTranslator();

      // Після посилання людина завжди потрапляє на /verify-email, хоч би звідки
      // прийшов лист: з реєстрації, входу на сайті чи в застосунку
      const link = new URL(url);
      link.searchParams.set("callbackURL", "/verify-email");

      waitUntil(
        sendEmail({
          to: user.email,
          subject: t("verifySubject"),
          htmlContent: `
            <p>${t("verifyIntro")}</p>
            <p><a href="${link.toString()}">${t("verifyLink")}</a></p>
            <p>${t("verifyNote")}</p>
          `,
        }),
      );
    },
  },

  hooks: { before: guardPasswords, after: clearAttemptsAfterSignIn },

  // За IP; спроби на один акаунт з різних адрес рахує guardPasswords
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
      "/send-verification-email": { window: 900, max: 3 },
      "/device-login/sign-in": { window: 600, max: 10 },
      "/device-login/create": { window: 3600, max: 10 },
    },
  },

  // Схема застосунку з app.json мобілки; exp:// для Expo Go плагін додає сам у dev
  trustedOrigins: ["familybudget://"],

  // expo() приймає сесію з мобілки, nextCookies має бути останнім у списку
  plugins: [expo(), deviceLogin(), nextCookies()],
});
