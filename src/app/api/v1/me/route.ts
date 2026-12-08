import { NextResponse } from "next/server";
import { apiError, withApi } from "@/lib/api";
import { getCurrentUser } from "@/lib/session";

// Поточний учасник сім'ї; доступний і зі статусом pending, щоб мобілка знала, куди вести
export const GET = withApi(async () => {
  const user = await getCurrentUser();

  if (!user) {
    return apiError(401, "unauthorized");
  }

  return NextResponse.json(user);
});
