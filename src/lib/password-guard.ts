import { APIError, createAuthMiddleware } from "better-auth/api";
import { isCommonPassword } from "@/lib/common-passwords";
import {
  clearRateLimit,
  hashKey,
  isRateLimited,
  limits,
} from "@/lib/rate-limit";

const SIGN_IN_PATH = "/sign-in/email";

// Де в запиті лежить новий пароль
const NEW_PASSWORD_FIELDS: Record<string, string | undefined> = {
  "/sign-up/email": "password",
  "/reset-password": "newPassword",
  "/change-password": "newPassword",
};

// Better Auth перевіряє тіло запиту вже після цього
const getString = (body: unknown, field: string): string => {
  const value: unknown =
    typeof body === "object" && body !== null
      ? Reflect.get(body, field)
      : undefined;

  return typeof value === "string" ? value : "";
};

export const clearSignInAttempts = (email: string): Promise<void> =>
  clearRateLimit(limits.loginEmail, hashKey(email));

// Спрацьовує і для запитів ззовні, і для форм сайту через auth.api
export const guardPasswords = createAuthMiddleware(async (ctx) => {
  if (ctx.path === SIGN_IN_PATH) {
    const email = getString(ctx.body, "email");

    if (await isRateLimited([limits.loginEmail, hashKey(email)])) {
      throw new APIError("TOO_MANY_REQUESTS", {
        code: "TOO_MANY_SIGN_INS",
        message: "Too many sign-in attempts. Try again later.",
      });
    }
  }

  const passwordField = NEW_PASSWORD_FIELDS[ctx.path];

  if (passwordField && isCommonPassword(getString(ctx.body, passwordField))) {
    throw new APIError("BAD_REQUEST", {
      code: "PASSWORD_TOO_COMMON",
      message: "Password is too common",
    });
  }
});

export const clearAttemptsAfterSignIn = createAuthMiddleware(async (ctx) => {
  if (ctx.path === SIGN_IN_PATH && ctx.context.newSession) {
    await clearSignInAttempts(ctx.context.newSession.user.email);
  }
});
