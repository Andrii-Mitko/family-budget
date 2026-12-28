import { NextResponse } from "next/server";
import type { z } from "zod";
import { ApiError, withApi } from "@/lib/api";
import type { pendingMembersSchema } from "@/lib/api-schema";
import { canManageSettings } from "@/lib/permissions";
import { requireApiUser } from "@/lib/session";
import { getPendingMembers } from "@/services/members";

// Заявки на приєднання до сім'ї; лише для власника й керуючих
export const GET = withApi(async () => {
  const user = await requireApiUser();

  if (!canManageSettings(user.role)) {
    throw new ApiError(403, "forbidden");
  }

  return NextResponse.json({
    members: await getPendingMembers(user),
  } satisfies z.infer<typeof pendingMembersSchema>);
});
