import "server-only";
import { deleteAccount, verifyPassword } from "@/lib/account";
import { isRateLimited, limits } from "@/lib/rate-limit";
import type { CurrentUser } from "@/lib/session";

export type DeleteAccountErrorCode =
  | "tooManyRequests"
  | "invalidPassword"
  | "unknown";

export type DeleteAccountResult =
  | { ok: true }
  | { ok: false; code: DeleteAccountErrorCode };

// Видалення акаунта з підтвердженням паролем; власник видаляє всю сім'ю
export async function deleteOwnAccount(
  user: CurrentUser,
  password: string,
): Promise<DeleteAccountResult> {
  // Без ліміту пароль можна було б підбирати через цю дію
  if (await isRateLimited([limits.accountDelete, user.userId])) {
    return { ok: false, code: "tooManyRequests" };
  }

  try {
    if (!(await verifyPassword(user.userId, password))) {
      return { ok: false, code: "invalidPassword" };
    }

    await deleteAccount(user);

    return { ok: true };
  } catch (error) {
    console.error("Не вдалося видалити акаунт", error);

    return { ok: false, code: "unknown" };
  }
}
