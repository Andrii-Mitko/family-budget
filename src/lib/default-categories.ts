import type { Types } from "mongoose";
import { Category } from "@/models/Category";
import { CategoryGroup } from "@/models/CategoryGroup";

type DefaultGroup = {
  name: string;
  icon: string;
  categories: string[];
};

// Назви категорій унікальні в межах сім’ї, тому дублів тут бути не повинно
const DEFAULT_GROUPS: DefaultGroup[] = [
  { name: "Авто", icon: "🚗", categories: ["АЗС", "СТО"] },
  { name: "Продукти", icon: "🛒", categories: ["АТБ", "Сільпо"] },
  { name: "Здоров’я", icon: "💊", categories: ["Аптеки", "Лікарні"] },
  {
    name: "Дім",
    icon: "🏠",
    categories: ["Комунальні", "Ремонт", "Побутова хімія"],
  },
  {
    name: "Транспорт",
    icon: "🚌",
    categories: ["Громадський транспорт", "Таксі"],
  },
  { name: "Одяг", icon: "👕", categories: ["Одяг", "Взуття"] },
];

export async function seedDefaultCategories(
  familyId: Types.ObjectId,
  userId: string,
): Promise<void> {
  const author = { createdBy: userId, updatedBy: userId };

  const groups = await CategoryGroup.insertMany(
    DEFAULT_GROUPS.map(({ name, icon }) => ({
      familyId,
      name,
      icon,
      ...author,
    })),
  );

  // insertMany зберігає порядок, тому групи відповідають DEFAULT_GROUPS за індексом
  await Category.insertMany(
    groups.flatMap((group, index) =>
      (DEFAULT_GROUPS[index]?.categories ?? []).map((name) => ({
        familyId,
        groupId: group._id,
        name,
        ...author,
      })),
    ),
  );
}
