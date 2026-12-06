import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { TIME_ZONE, getTodayIso } from "@/lib/format";
import { canManageSettings } from "@/lib/permissions";
import type { CurrentUser } from "@/lib/session";
import { Category, type CategoryDocument } from "@/models/Category";
import {
  CategoryGroup,
  type CategoryGroupDocument,
} from "@/models/CategoryGroup";
import {
  CategorySubgroup,
  type CategorySubgroupDocument,
} from "@/models/CategorySubgroup";
import { Expense, type ExpenseDocument } from "@/models/Expense";

export type PickerCategory = {
  id: string;
  name: string;
  // null: категорія прямо в розділі
  subgroupId: string | null;
};

export type PickerGroup = {
  id: string;
  name: string;
  icon: string | null;
  // Усі видимі категорії розділу, зокрема з підрозділів
  categories: PickerCategory[];
  // Лише видимі підрозділи, в яких є категорії; порядок за назвою
  subgroups: { id: string; name: string }[];
};

export type ExpenseListItem = {
  id: string;
  categoryId: string;
  categoryName: string;
  amount: number;
  date: string;
  authorName: string;
  time: string;
  canDelete: boolean;
  canEdit: boolean;
};

export type ExpensesPageData = {
  groups: PickerGroup[];
  expenses: ExpenseListItem[];
  dayTotal: number;
};

type ExpensesPageOptions = {
  // Тег для Intl: uk-UA або en-US
  locale: string;
  // Назва для витрат, категорію яких видалено
  uncategorizedLabel: string;
};

type ExpenseRow = ExpenseDocument & { _id: Types.ObjectId; createdAt: Date };

type WithId<T> = T & { _id: Types.ObjectId };

// Спільне для введення витрат і редагування на сторінці місяця
export function toPickerGroups(
  groups: WithId<Pick<CategoryGroupDocument, "name" | "icon">>[],
  subgroups: WithId<
    Pick<CategorySubgroupDocument, "groupId" | "name" | "isHidden">
  >[],
  categories: WithId<
    Pick<CategoryDocument, "groupId" | "subgroupId" | "name" | "isHidden">
  >[],
): PickerGroup[] {
  const subgroupById = new Map(
    subgroups.map((subgroup) => [subgroup._id.toString(), subgroup]),
  );

  return groups
    .map((group) => {
      const groupId = group._id.toString();
      const pickerCategories: PickerCategory[] = [];

      for (const category of categories) {
        if (category.isHidden || category.groupId.toString() !== groupId) {
          continue;
        }

        const subgroup = category.subgroupId
          ? subgroupById.get(category.subgroupId.toString())
          : undefined;
        let subgroupId: string | null = null;

        // Підрозділ з іншого розділу або видалений — категорія лежить у розділі
        if (subgroup && subgroup.groupId.toString() === groupId) {
          // Категорії прихованого підрозділу не показуємо, як і приховані категорії
          if (subgroup.isHidden) {
            continue;
          }

          subgroupId = subgroup._id.toString();
        }

        pickerCategories.push({
          id: category._id.toString(),
          name: category.name,
          subgroupId,
        });
      }

      const usedSubgroups = new Set(
        pickerCategories.map((category) => category.subgroupId),
      );

      return {
        id: groupId,
        name: group.name,
        icon: group.icon ?? null,
        categories: pickerCategories,
        subgroups: subgroups
          .filter((subgroup) => usedSubgroups.has(subgroup._id.toString()))
          .map((subgroup) => ({
            id: subgroup._id.toString(),
            name: subgroup.name,
          })),
      };
    })
    .filter((group) => group.categories.length > 0);
}

export async function getExpensesPageData(
  user: CurrentUser,
  { locale, uncategorizedLabel }: ExpensesPageOptions,
): Promise<ExpensesPageData> {
  await connectDB();

  const timeFormatter = new Intl.DateTimeFormat(locale, {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: TIME_ZONE,
  });

  const familyId = new Types.ObjectId(user.familyId);

  const [groups, subgroups, categories, rows] = await Promise.all([
    CategoryGroup.find({ familyId, isHidden: false })
      .collation({ locale: "uk" })
      .sort({ name: 1 })
      .lean(),
    CategorySubgroup.find({ familyId })
      .collation({ locale: "uk" })
      .sort({ name: 1 })
      .lean(),
    Category.find({ familyId })
      .collation({ locale: "uk" })
      .sort({ name: 1 })
      .lean(),
    Expense.find({ familyId, date: getTodayIso() })
      .sort({ createdAt: -1 })
      .lean<ExpenseRow[]>(),
  ]);

  // Приховані категорії лишаємо лише для назв у списку витрат
  const names = new Map(
    categories.map((category) => [category._id.toString(), category.name]),
  );
  const isAdmin = canManageSettings(user.role);

  return {
    groups: toPickerGroups(groups, subgroups, categories),
    expenses: rows.map((row) => {
      const canManage =
        isAdmin || String(row.createdBy) === String(user.userId);

      return {
        id: row._id.toString(),
        categoryId: row.categoryId.toString(),
        categoryName:
          names.get(row.categoryId.toString()) ?? uncategorizedLabel,
        amount: row.amount,
        date: row.date,
        authorName: row.createdByName,
        time: timeFormatter.format(row.createdAt),
        canDelete: canManage,
        canEdit: canManage,
      };
    }),
    dayTotal: rows.reduce((sum, row) => sum + row.amount, 0),
  };
}
