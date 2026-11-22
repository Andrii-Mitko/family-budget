import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { canManageSettings } from "@/lib/permissions";
import type { CurrentUser } from "@/lib/session";
import { Member } from "@/models/Member";

// Кількість заявок у стані очікування; лише для тих, хто їх підтверджує
export async function getPendingCount(user: CurrentUser): Promise<number> {
  if (!canManageSettings(user.role)) {
    return 0;
  }

  await connectDB();

  return Member.countDocuments({
    familyId: new Types.ObjectId(user.familyId),
    status: "pending",
  });
}
