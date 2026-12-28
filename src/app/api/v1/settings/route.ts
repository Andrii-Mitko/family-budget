import { NextResponse } from "next/server";
import type { z } from "zod";
import { withApi } from "@/lib/api";
import type { settingsSchema } from "@/lib/api-schema";
import { getSettingsData } from "@/lib/data/settings";
import { requireApiUser } from "@/lib/session";

// Налаштування сім'ї; кожен бачить лише розділи, доступні його ролі
export const GET = withApi(async () => {
  const user = await requireApiUser();

  return NextResponse.json(
    (await getSettingsData(user)) satisfies z.infer<typeof settingsSchema>,
  );
});
