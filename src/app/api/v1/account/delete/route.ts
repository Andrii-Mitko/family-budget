import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, withApi, getApiLocale } from "@/lib/api";
import { getCurrentUser } from "@/lib/session";
import {
  deleteOwnAccount,
  type DeleteAccountErrorCode,
} from "@/services/account";
import { translateFieldErrors } from "@/lib/field-errors";

const STATUS_BY_CODE: Record<DeleteAccountErrorCode, number> = {
  tooManyRequests: 429,
  invalidPassword: 403,
  unknown: 500,
};

const deleteSchema = z.object({ password: z.string().min(1) });

// Видалити свій акаунт: { password }. Власник видаляє всю сім'ю.
// POST, а не DELETE: тіло з паролем у DELETE-запиті підтримують не всі клієнти
export const POST = withApi(async (request: Request) => {
  // Учасник у статусі pending теж може видалити акаунт, тому без requireApiUser
  const user = await getCurrentUser();

  if (!user) {
    return apiError(401, "unauthorized");
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = deleteSchema.safeParse(body);

  if (!parsed.success) {
    return apiError(
      400,
      "validation",
      await translateFieldErrors(parsed.error, getApiLocale(request).locale),
    );
  }

  const result = await deleteOwnAccount(user, parsed.data.password);

  if (!result.ok) {
    return apiError(STATUS_BY_CODE[result.code], result.code);
  }

  return NextResponse.json({ deleted: true });
});
