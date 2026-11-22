import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { generateInviteCode } from "@/lib/invite-code";
import { Family } from "@/models/Family";
import { isDuplicateError } from "./mongo-errors";

const MAX_ATTEMPTS = 5;

export async function createFamily(name: string) {
  await connectDB();

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    try {
      return await Family.create({ name, inviteCode: generateInviteCode() });
    } catch (error) {
      // Колізія коду малоймовірна, але повторюємо
      if (!isDuplicateError(error)) {
        throw error;
      }
    }
  }

  throw new Error("Не вдалося згенерувати код сім’ї");
}

export async function regenerateInviteCode(familyId: string): Promise<string> {
  await connectDB();

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const code = generateInviteCode();

    try {
      await Family.updateOne(
        { _id: new Types.ObjectId(familyId) },
        { inviteCode: code },
      );

      return code;
    } catch (error) {
      if (!isDuplicateError(error)) {
        throw error;
      }
    }
  }

  throw new Error("Не вдалося згенерувати код сім’ї");
}

// Для старих сімей без коду створює його при першому зверненні
export async function getInviteCode(familyId: string): Promise<string> {
  await connectDB();

  const family = await Family.findById(familyId).select("inviteCode").lean();

  return family?.inviteCode ?? regenerateInviteCode(familyId);
}
