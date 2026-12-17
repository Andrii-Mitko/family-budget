import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, withApi, getApiLocale } from "@/lib/api";
import { requireApiUser } from "@/lib/session";
import { presetSchema } from "@/lib/validations/avatar";
import {
  removeAvatar,
  setPresetAvatar,
  uploadAvatar,
  type AvatarErrorCode,
  type AvatarResult,
} from "@/services/profile";
import { translateFieldErrors } from "@/lib/field-errors";

const STATUS_BY_CODE: Record<AvatarErrorCode, number> = {
  tooManyRequests: 429,
  fileTooLarge: 413,
  invalidImage: 400,
  unknown: 500,
};

const avatarResponse = (result: AvatarResult): Response =>
  result.ok
    ? NextResponse.json({ avatar: result.avatar })
    : apiError(STATUS_BY_CODE[result.code], result.code);

// Завантажити фото: multipart/form-data з полем "avatar"
export const POST = withApi(async (request: Request) => {
  const user = await requireApiUser();
  const formData = await request.formData().catch(() => null);
  const file = formData?.get("avatar");

  if (!(file instanceof File)) {
    return apiError(400, "invalidImage");
  }

  return avatarResponse(
    await uploadAvatar(user, Buffer.from(await file.arrayBuffer())),
  );
});

// Вибрати готовий аватар: { preset: "cat" | "dog" | ... }
export const PATCH = withApi(async (request: Request) => {
  const user = await requireApiUser();
  const body: unknown = await request.json().catch(() => null);
  const parsed = z.object({ preset: presetSchema }).safeParse(body);

  if (!parsed.success) {
    return apiError(
      400,
      "validation",
      await translateFieldErrors(parsed.error, getApiLocale(request).locale),
    );
  }

  return avatarResponse(await setPresetAvatar(user, parsed.data.preset));
});

// Прибрати аватар: залишиться перша літера імені
export const DELETE = withApi(async () => {
  const user = await requireApiUser();

  await removeAvatar(user);

  return NextResponse.json({ avatar: null });
});
