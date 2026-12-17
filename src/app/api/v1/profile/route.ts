import { NextResponse } from "next/server";
import { apiError, withApi, getApiLocale } from "@/lib/api";
import { requireApiUser } from "@/lib/session";
import { displayNameSchema } from "@/lib/validations/budget";
import { updateDisplayName } from "@/services/profile";
import { translateFieldErrors } from "@/lib/field-errors";

// Змінити своє ім'я: { displayName }
export const PATCH = withApi(async (request: Request) => {
  const user = await requireApiUser();
  const body: unknown = await request.json().catch(() => null);
  const parsed = displayNameSchema.safeParse(body);

  if (!parsed.success) {
    return apiError(
      400,
      "validation",
      await translateFieldErrors(parsed.error, getApiLocale(request).locale),
    );
  }

  await updateDisplayName(user, parsed.data.displayName);

  return NextResponse.json({ displayName: parsed.data.displayName });
});
