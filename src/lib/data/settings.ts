import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import type { MemberStatus, Role } from "@/lib/permissions";
import { BudgetItem } from "@/models/BudgetItem";
import { Category } from "@/models/Category";
import { Member } from "@/models/Member";
import { Period } from "@/models/Period";

export type SettingsItem = { id: string; title: string; amount: number };
export type SettingsCategory = { id: string; name: string; isHidden: boolean };
export type SettingsMember = {
  id: string;
  displayName: string;
  role: Role;
  status: MemberStatus;
};

export type SettingsData = {
  period: { startDate: string; endDate: string } | null;
  income: SettingsItem[];
  fixed: SettingsItem[];
  categories: SettingsCategory[];
  members: SettingsMember[];
};

export async function getSettingsData(familyId: string): Promise<SettingsData> {
  await connectDB();

  const familyObjectId = new Types.ObjectId(familyId);

  const [period, categories, members] = await Promise.all([
    Period.findOne({ familyId: familyObjectId, isActive: true }).lean(),
    Category.find({ familyId: familyObjectId }).sort({ name: 1 }).lean(),
    Member.find({ familyId: familyObjectId }).sort({ createdAt: 1 }).lean(),
  ]);

  const items = period
    ? await BudgetItem.find({ familyId: familyObjectId, periodId: period._id })
        .sort({ createdAt: 1 })
        .lean()
    : [];

  const toItem = (item: (typeof items)[number]): SettingsItem => ({
    id: item._id.toString(),
    title: item.title,
    amount: item.amount,
  });

  return {
    period: period
      ? { startDate: period.startDate, endDate: period.endDate }
      : null,
    income: items.filter((item) => item.type === "income").map(toItem),
    fixed: items.filter((item) => item.type === "fixed").map(toItem),
    categories: categories.map((category) => ({
      id: category._id.toString(),
      name: category.name,
      isHidden: category.isHidden,
    })),
    members: members.map((member) => ({
      id: member._id.toString(),
      displayName: member.displayName,
      role: member.role,
      status: member.status,
    })),
  };
}
