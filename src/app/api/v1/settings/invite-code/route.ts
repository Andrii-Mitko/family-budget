import { NextResponse } from "next/server";
import { withApi } from "@/lib/api";
import { requireApiOwner } from "@/lib/session";
import { regenerateFamilyCode } from "@/services/settings";

// Новий код запрошення; старий одразу перестає діяти
export const POST = withApi(async () => {
  const owner = await requireApiOwner();

  return NextResponse.json({ inviteCode: await regenerateFamilyCode(owner) });
});
