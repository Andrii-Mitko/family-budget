import { createHash, randomBytes } from "node:crypto";
import type { BetterAuthPlugin } from "better-auth";
import {
  APIError,
  createAuthEndpoint,
  createAuthMiddleware,
  sessionMiddleware,
} from "better-auth/api";
import { setSessionCookie } from "better-auth/cookies";
import type { ClientSession } from "mongoose";
import { z } from "zod";
import { connectDB } from "@/lib/db";
import { objectIdSchema } from "@/lib/validations/budget";
import { DeviceLogin } from "@/models/DeviceLogin";

// Вхід за відбитком у застосунку без пароля на телефоні. Після входу застосунок
// отримує ключ пристрою й ховає його за відбитком; ключ міняється на нову сесію.
// Ключ можна відкликати, а зміна чи скидання пароля стирає всі ключі людини

// Телефон, яким не користувалися пів року, попросить пароль
const TOKEN_LIFETIME_MS = 180 * 24 * 60 * 60 * 1000;

const tokenBody = z.object({ token: z.string().min(1).max(200) });
const idBody = z.object({ id: objectIdSchema });

// Ключ випадковий (256 біт), тож повільний хеш, як для паролів, не потрібен
const hashToken = (token: string): string =>
  createHash("sha256").update(token).digest("hex");

const getExpiry = (): Date => new Date(Date.now() + TOKEN_LIFETIME_MS);

// session — якщо ключі зникають разом з акаунтом, в одній транзакції
export async function revokeDeviceLogins(
  userIds: string[],
  session?: ClientSession,
): Promise<void> {
  await connectDB();
  await DeviceLogin.deleteMany({ userId: { $in: userIds } }, { session });
}

export const deviceLogin = () =>
  ({
    id: "device-login",
    endpoints: {
      // Новий ключ для того, хто вже увійшов
      createDeviceLogin: createAuthEndpoint(
        "/device-login/create",
        { method: "POST", use: [sessionMiddleware] },
        async (ctx) => {
          const token = randomBytes(32).toString("base64url");

          await connectDB();
          const { _id } = await DeviceLogin.create({
            tokenHash: hashToken(token),
            userId: ctx.context.session.user.id,
            expiresAt: getExpiry(),
          });

          // id не секретний: за ним ключ можна відкликати, але не увійти
          return ctx.json({ id: _id.toString(), token });
        },
      ),

      // Ключ → нова сесія. Строк ключа щоразу продовжується
      signInDeviceLogin: createAuthEndpoint(
        "/device-login/sign-in",
        { method: "POST", body: tokenBody },
        async (ctx) => {
          await connectDB();

          const stored = await DeviceLogin.findOneAndUpdate(
            {
              tokenHash: hashToken(ctx.body.token),
              // TTL прибирає записи із затримкою, тому строк перевіряємо й тут
              expiresAt: { $gt: new Date() },
            },
            { $set: { expiresAt: getExpiry() } },
          ).lean();

          const user = stored
            ? await ctx.context.internalAdapter.findUserById(stored.userId)
            : null;

          if (!user) {
            throw new APIError("UNAUTHORIZED", {
              code: "INVALID_DEVICE_TOKEN",
              message: "Invalid device token",
            });
          }

          const session = await ctx.context.internalAdapter.createSession(
            user.id,
          );

          await setSessionCookie(ctx, { session, user });

          return ctx.json({ success: true });
        },
      ),

      // Вимкнути вхід за відбитком на своєму пристрої
      revokeDeviceLogin: createAuthEndpoint(
        "/device-login/revoke",
        { method: "POST", body: idBody, use: [sessionMiddleware] },
        async (ctx) => {
          await connectDB();
          await DeviceLogin.deleteOne({
            _id: ctx.body.id,
            userId: ctx.context.session.user.id,
          });

          return ctx.json({ success: true });
        },
      ),
    },
    hooks: {
      after: [
        {
          // Скидання пароля стирає ключі через onPasswordReset в auth.ts
          matcher: (ctx) => ctx.path === "/change-password",
          handler: createAuthMiddleware(async (ctx) => {
            const userId =
              ctx.context.newSession?.user.id ?? ctx.context.session?.user.id;

            if (userId) {
              await revokeDeviceLogins([userId]);
            }
          }),
        },
      ],
    },
  }) satisfies BetterAuthPlugin;
