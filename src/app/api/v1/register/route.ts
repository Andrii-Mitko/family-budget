import { NextResponse } from "next/server";
import { apiError, withApi, getApiLocale } from "@/lib/api";
import { registerSchema } from "@/lib/validations/auth";
import { registerUser, type RegisterErrorCode } from "@/services/registration";
import { translateFieldErrors } from "@/lib/field-errors";

const STATUS_BY_CODE: Record<RegisterErrorCode, number> = {
  tooManyRequests: 429,
  invalidInviteCode: 400,
  signUpFailed: 409,
  unknown: 500,
};

// Реєстрація з мобілки: та сама логіка, що й у registerAction
export const POST = withApi(async (request: Request) => {
  const body: unknown = await request.json().catch(() => null);
  const parsed = registerSchema.safeParse(body);

  if (!parsed.success) {
    return apiError(
      400,
      "validation",
      await translateFieldErrors(parsed.error, getApiLocale(request).locale),
    );
  }

  const result = await registerUser(parsed.data);

  if (!result.ok) {
    return apiError(STATUS_BY_CODE[result.code], result.code);
  }

  // Сесії немає: застосунок покаже «Перевірте пошту», вхід — після листа
  return NextResponse.json({ status: result.status }, { status: 201 });
});
