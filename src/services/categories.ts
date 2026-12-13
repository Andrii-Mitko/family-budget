import "server-only";
import { Types } from "mongoose";
import { writeAudit } from "@/lib/audit";
import { connectDB } from "@/lib/db";
import { isDuplicateError } from "@/lib/mongo-errors";
import type { CurrentUser } from "@/lib/session";
import { Category } from "@/models/Category";
import { CategoryGroup } from "@/models/CategoryGroup";
import { Expense } from "@/models/Expense";

// Права перевіряє той, хто викликає: action через requireAdmin,
// API через requireApiAdmin. Сервіс лише виконує дію в межах сім'ї

export type GroupInput = {
  name: string;
  // Без іконки розділ показується лише з назвою
  icon: string | undefined;
};

export type CategoryInput = {
  groupId: string;
  name: string;
};

export type CategoryErrorCode =
  | "notFound"
  | "groupNotFound"
  | "groupExists"
  | "categoryExists";

export type CategoryResult =
  | { ok: true; id: string }
  | { ok: false; code: CategoryErrorCode };

// hidden: true, якщо за розділом чи категорією були витрати і їх лише приховано
export type RemoveResult =
  | { ok: true; id: string; hidden: boolean }
  | { ok: false; code: "notFound" };

const toId = (id: string): Types.ObjectId => new Types.ObjectId(id);

/* ---------- Розділи ---------- */

export async function addGroup(
  admin: CurrentUser,
  data: GroupInput,
): Promise<CategoryResult> {
  await connectDB();

  try {
    const group = await CategoryGroup.create({
      name: data.name,
      icon: data.icon,
      familyId: toId(admin.familyId),
      createdBy: admin.userId,
      updatedBy: admin.userId,
    });

    await writeAudit({
      actor: admin,
      action: "group.create",
      entity: "CategoryGroup",
      entityId: group._id.toString(),
      details: { name: group.name, icon: group.icon },
    });

    return { ok: true, id: group._id.toString() };
  } catch (error) {
    if (isDuplicateError(error)) {
      return { ok: false, code: "groupExists" };
    }

    throw error;
  }
}

export async function updateGroup(
  admin: CurrentUser,
  id: string,
  data: GroupInput,
): Promise<CategoryResult> {
  const { name, icon } = data;

  await connectDB();

  try {
    const group = await CategoryGroup.findOneAndUpdate(
      { _id: id, familyId: toId(admin.familyId) },
      // Без іконки поле видаляється з документа
      icon
        ? { $set: { name, icon, updatedBy: admin.userId } }
        : { $set: { name, updatedBy: admin.userId }, $unset: { icon: 1 } },
    );

    if (!group) {
      return { ok: false, code: "notFound" };
    }

    await writeAudit({
      actor: admin,
      action: "group.update",
      entity: "CategoryGroup",
      entityId: id,
      details: { from: group.name, to: name, icon },
    });

    return { ok: true, id };
  } catch (error) {
    if (isDuplicateError(error)) {
      return { ok: false, code: "groupExists" };
    }

    throw error;
  }
}

// Категорії без витрат видаляються, використані ховаються разом із розділом
export async function removeGroup(
  admin: CurrentUser,
  id: string,
): Promise<RemoveResult> {
  await connectDB();

  const familyId = toId(admin.familyId);
  const group = await CategoryGroup.findOne({ _id: id, familyId });

  if (!group) {
    return { ok: false, code: "notFound" };
  }

  const categories = await Category.find({ familyId, groupId: group._id })
    .select("_id")
    .lean();
  const categoryIds = categories.map((category) => category._id);

  const usedIds = (
    await Expense.distinct("categoryId", {
      familyId,
      categoryId: { $in: categoryIds },
    })
  ).map((value) => String(value));

  const unused = categoryIds.filter(
    (value) => !usedIds.includes(String(value)),
  );

  if (unused.length > 0) {
    await Category.deleteMany({ familyId, _id: { $in: unused } });
  }

  const hidden = usedIds.length > 0;

  if (hidden) {
    await Category.updateMany(
      { familyId, _id: { $in: usedIds.map(toId) } },
      { isHidden: true, updatedBy: admin.userId },
    );

    group.isHidden = true;
    group.updatedBy = admin.userId;
    await group.save();
  } else {
    await group.deleteOne();
  }

  await writeAudit({
    actor: admin,
    action: hidden ? "group.hide" : "group.delete",
    entity: "CategoryGroup",
    entityId: id,
    details: { name: group.name },
  });

  return { ok: true, id, hidden };
}

export async function restoreGroup(
  admin: CurrentUser,
  id: string,
): Promise<CategoryResult> {
  await connectDB();

  const group = await CategoryGroup.findOneAndUpdate(
    { _id: id, familyId: toId(admin.familyId) },
    { isHidden: false, updatedBy: admin.userId },
  );

  if (!group) {
    return { ok: false, code: "notFound" };
  }

  await writeAudit({
    actor: admin,
    action: "group.restore",
    entity: "CategoryGroup",
    entityId: id,
    details: { name: group.name },
  });

  return { ok: true, id };
}

/* ---------- Категорії ---------- */

export async function addCategory(
  admin: CurrentUser,
  data: CategoryInput,
): Promise<CategoryResult> {
  await connectDB();

  const familyId = toId(admin.familyId);
  const group = await CategoryGroup.findOne({
    _id: data.groupId,
    familyId,
    isHidden: false,
  });

  if (!group) {
    return { ok: false, code: "groupNotFound" };
  }

  try {
    const category = await Category.create({
      name: data.name,
      groupId: group._id,
      familyId,
      createdBy: admin.userId,
      updatedBy: admin.userId,
    });

    await writeAudit({
      actor: admin,
      action: "category.create",
      entity: "Category",
      entityId: category._id.toString(),
      details: { name: category.name, group: group.name },
    });

    return { ok: true, id: category._id.toString() };
  } catch (error) {
    if (isDuplicateError(error)) {
      return { ok: false, code: "categoryExists" };
    }

    throw error;
  }
}

export async function renameCategory(
  admin: CurrentUser,
  id: string,
  name: string,
): Promise<CategoryResult> {
  await connectDB();

  try {
    const category = await Category.findOneAndUpdate(
      { _id: id, familyId: toId(admin.familyId) },
      { name, updatedBy: admin.userId },
    );

    if (!category) {
      return { ok: false, code: "notFound" };
    }

    await writeAudit({
      actor: admin,
      action: "category.rename",
      entity: "Category",
      entityId: id,
      details: { from: category.name, to: name },
    });

    return { ok: true, id };
  } catch (error) {
    if (isDuplicateError(error)) {
      return { ok: false, code: "categoryExists" };
    }

    throw error;
  }
}

// Не використана категорія видаляється, використана ховається
export async function removeCategory(
  admin: CurrentUser,
  id: string,
): Promise<RemoveResult> {
  await connectDB();

  const familyId = toId(admin.familyId);
  const category = await Category.findOne({ _id: id, familyId });

  if (!category) {
    return { ok: false, code: "notFound" };
  }

  const hidden = Boolean(
    await Expense.exists({ familyId, categoryId: category._id }),
  );

  if (hidden) {
    category.isHidden = true;
    category.updatedBy = admin.userId;
    await category.save();
  } else {
    await category.deleteOne();
  }

  await writeAudit({
    actor: admin,
    action: hidden ? "category.hide" : "category.delete",
    entity: "Category",
    entityId: id,
    details: { name: category.name },
  });

  return { ok: true, id, hidden };
}

export async function restoreCategory(
  admin: CurrentUser,
  id: string,
): Promise<CategoryResult> {
  await connectDB();

  const familyId = toId(admin.familyId);
  const category = await Category.findOneAndUpdate(
    { _id: id, familyId },
    { isHidden: false, updatedBy: admin.userId },
  );

  if (!category) {
    return { ok: false, code: "notFound" };
  }

  // Категорія в прихованому розділі була б невидимою
  await CategoryGroup.updateOne(
    { _id: category.groupId, familyId },
    { isHidden: false },
  );

  await writeAudit({
    actor: admin,
    action: "category.restore",
    entity: "Category",
    entityId: id,
    details: { name: category.name },
  });

  return { ok: true, id };
}
