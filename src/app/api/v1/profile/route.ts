import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, withApi } from "@/lib/api";
import { requireApiUser } from "@/lib/session";
import { displayNameSchema } from "@/lib/validations/budget";
import { updateDisplayName } from "@/services/profile";

// Змінити своє ім'я: { displayName }
export const PATCH = withApi(async (request: Request) => {
  const user = await requireApiUser();
  const body: unknown = await request.json().catch(() => null);
  const parsed = displayNameSchema.safeParse(body);

  if (!parsed.success) {
    return apiError(
      400,
      "validation",
      z.flattenError(parsed.error).fieldErrors,
    );
  }

  await updateDisplayName(user, parsed.data.displayName);

  return NextResponse.json({ displayName: parsed.data.displayName });
});
