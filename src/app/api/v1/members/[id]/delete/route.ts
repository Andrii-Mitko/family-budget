import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, apiError, withApi, getApiLocale } from "@/lib/api";
import { requireApiAdmin } from "@/lib/session";
import { objectIdSchema } from "@/lib/validations/budget";
import {
  removeFamilyMember,
  type RemoveMemberErrorCode,
} from "@/services/account";
import { translateFieldErrors } from "@/lib/field-errors";

type RouteContext = { params: Promise<{ id: string }> };

const STATUS_BY_CODE: Record<RemoveMemberErrorCode, number> = {
  tooManyRequests: 429,
  invalidPassword: 403,
  memberNotFound: 404,
  forbidden: 403,
  unknown: 500,
};

const deleteSchema = z.object({ password: z.string().min(1) });

// Видалити акаунт учасника сім'ї: { password } того, хто видаляє.
// POST, а не DELETE: тіло з паролем у DELETE-запиті підтримують не всі клієнти
export const POST = withApi(async (request: Request, context: RouteContext) => {
  const admin = await requireApiAdmin();
  const id = objectIdSchema.safeParse((await context.params).id);

  if (!id.success) {
    throw new ApiError(404, "memberNotFound");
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

  const result = await removeFamilyMember(admin, id.data, parsed.data.password);

  if (!result.ok) {
    return apiError(STATUS_BY_CODE[result.code], result.code);
  }

  return NextResponse.json({ deleted: true });
});
