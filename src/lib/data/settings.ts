import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { getInviteCode } from "@/lib/family";
import {
  canManageAdmins,
  canManageSettings,
  type MemberStatus,
  type Role,
} from "@/lib/permissions";
import type { CurrentUser } from "@/lib/session";
import { BudgetItem } from "@/models/BudgetItem";
import { Category } from "@/models/Category";
import { CategoryGroup } from "@/models/CategoryGroup";
import { Expense } from "@/models/Expense";
import { Family } from "@/models/Family";
import { Member } from "@/models/Member";

export type SettingsItem = { id: string; title: string; amount: number };

export type SettingsCategory = {
  id: string;
  name: string;
  isHidden: boolean;
  // Є витрати: категорію можна лише приховати
  isUsed: boolean;
};

export type SettingsGroup = {
  id: string;
  name: string;
  icon: string | null;
  isHidden: boolean;
  isUsed: boolean;
  categories: SettingsCategory[];
};

export type SettingsMember = {
  id: string;
  displayName: string;
  role: Role;
  status: MemberStatus;
};

export type SettingsData = {
  periodStartDay: number;
  inviteCode: string | null;
  income: SettingsItem[];
  fixed: SettingsItem[];
  groups: SettingsGroup[];
  members: SettingsMember[];
};

// Дані завантажуються лише для тих розділів, які доступні ролі
export async function getSettingsData(
  user: CurrentUser,
): Promise<SettingsData> {
  await connectDB();

  const familyId = new Types.ObjectId(user.familyId);
  const isAdmin = canManageSettings(user.role);
  const isOwner = canManageAdmins(user.role);

  const [family, groups, categories, members, items, usedCategoryIds] =
    await Promise.all([
      isOwner
        ? Family.findById(familyId).select("periodStartDay").lean()
        : null,
      isAdmin
        ? CategoryGroup.find({ familyId })
            .collation({ locale: "uk" })
            .sort({ name: 1 })
            .lean()
        : [],
      isAdmin
        ? Category.find({ familyId })
            .collation({ locale: "uk" })
            .sort({ name: 1 })
            .lean()
        : [],
      isAdmin ? Member.find({ familyId }).sort({ createdAt: 1 }).lean() : [],
      isOwner
        ? BudgetItem.find({ familyId }).sort({ createdAt: 1 }).lean()
        : [],
      isAdmin ? Expense.distinct("categoryId", { familyId }) : [],
    ]);

  const inviteCode = isAdmin ? await getInviteCode(user.familyId) : null;
  const used = new Set(usedCategoryIds.map(String));

  const toItem = (item: (typeof items)[number]): SettingsItem => ({
    id: item._id.toString(),
    title: item.title,
    amount: item.amount,
  });

  const groupRows: SettingsGroup[] = groups.map((group) => {
    const groupCategories: SettingsCategory[] = categories
      .filter(
        (category) => category.groupId.toString() === group._id.toString(),
      )
      .map((category) => ({
        id: category._id.toString(),
        name: category.name,
        isHidden: category.isHidden,
        isUsed: used.has(category._id.toString()),
      }));

    return {
      id: group._id.toString(),
      name: group.name,
      icon: group.icon ?? null,
      isHidden: group.isHidden,
      isUsed: groupCategories.some((category) => category.isUsed),
      categories: groupCategories,
    };
  });

  return {
    periodStartDay: family?.periodStartDay ?? 1,
    inviteCode,
    income: items.filter((item) => item.type === "income").map(toItem),
    fixed: items.filter((item) => item.type === "fixed").map(toItem),
    groups: groupRows,
    members: members.map((member) => ({
      id: member._id.toString(),
      displayName: member.displayName,
      role: member.role,
      status: member.status,
    })),
  };
}
