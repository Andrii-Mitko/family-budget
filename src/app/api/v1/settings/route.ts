import { NextResponse } from "next/server";
import { withApi } from "@/lib/api";
import { getSettingsData } from "@/lib/data/settings";
import { requireApiUser } from "@/lib/session";

// Налаштування сім'ї; кожен бачить лише розділи, доступні його ролі
export const GET = withApi(async () => {
  const user = await requireApiUser();

  return NextResponse.json(await getSettingsData(user));
});
