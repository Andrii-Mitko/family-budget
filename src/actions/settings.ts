"use server";

import { revalidatePath } from "next/cache";
import { Types } from "mongoose";
import { z } from "zod";
import { writeAudit } from "@/lib/audit";
import { connectDB } from "@/lib/db";
import { regenerateInviteCode } from "@/lib/family";
import { getFormValues, type FormState } from "@/lib/form-state";
import { requireAdmin, requireOwner, requireUser } from "@/lib/session";
import {
  budgetItemSchema,
  budgetItemUpdateSchema,
  categoryPlacementSchema,
  categorySchema,
  displayNameSchema,
  groupSchema,
  groupUpdateSchema,
  memberRoleSchema,
  objectIdSchema,
  optionalObjectIdSchema,
  renameSchema,
  subgroupSchema,
} from "@/lib/validations/budget";
import { BudgetItem } from "@/models/BudgetItem";
import { Category } from "@/models/Category";
import { CategoryGroup } from "@/models/CategoryGroup";
import { CategorySubgroup } from "@/models/CategorySubgroup";
import { Expense } from "@/models/Expense";
import { Member } from "@/models/Member";
import { isDuplicateError } from "@/lib/mongo-errors";
import { closePastPeriods } from "@/lib/period-history";

const revalidateAll = (): void => revalidatePath("/", "layout");

const toId = (id: string): Types.ObjectId => new Types.ObjectId(id);

const invalid = (error: z.ZodError, formData: FormData): FormState => ({
  fieldErrors: z.flattenError(error).fieldErrors,
  values: getFormValues(formData),
});

const getId = (formData: FormData): string | null => {
  const result = objectIdSchema.safeParse(formData.get("id"));
  return result.success ? result.data : null;
};

/* ---------- Профіль (усі) ---------- */

export async function updateDisplayNameAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const parsed = displayNameSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return invalid(parsed.error, formData);
  }

  await connectDB();

  const { displayName } = parsed.data;

  await Member.updateOne({ userId: user.userId }, { displayName });

  // Автор у вже внесених витратах теж отримує нове ім’я
  await Expense.updateMany(
    { familyId: toId(user.familyId), createdBy: user.userId },
    { createdByName: displayName },
  );

  await writeAudit({
    actor: user,
    action: "member.rename",
    entity: "Member",
    entityId: user.userId,
    details: { from: user.displayName, to: displayName },
  });

  revalidateAll();

  return { success: true };
}

/* ---------- Глава сім’ї: доходи, постійні витрати ---------- */

export async function regenerateInviteCodeAction(): Promise<void> {
  const owner = await requireOwner();

  await regenerateInviteCode(owner.familyId);

  await writeAudit({
    actor: owner,
    action: "family.regenerateInviteCode",
    entity: "Family",
    entityId: owner.familyId,
  });

  revalidateAll();
}

export async function addBudgetItemAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const owner = await requireOwner();
  const parsed = budgetItemSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return invalid(parsed.error, formData);
  }

  await connectDB();

  const item = await BudgetItem.create({
    ...parsed.data,
    familyId: toId(owner.familyId),
    createdBy: owner.userId,
    updatedBy: owner.userId,
  });

  await writeAudit({
    actor: owner,
    action: "budgetItem.create",
    entity: "BudgetItem",
    entityId: item._id.toString(),
    details: parsed.data,
  });

  revalidateAll();

  return { success: true };
}

export async function deleteBudgetItemAction(
  formData: FormData,
): Promise<void> {
  const owner = await requireOwner();
  const id = getId(formData);

  if (!id) {
    return;
  }

  await connectDB();

  // Спочатку фіксуємо минулі періоди з цією статтею
  await closePastPeriods(owner.familyId);

  // Фільтр по familyId не дає видалити чужий запис
  const item = await BudgetItem.findOneAndDelete({
    _id: id,
    familyId: toId(owner.familyId),
  });
  if (item) {
    await writeAudit({
      actor: owner,
      action: "budgetItem.delete",
      entity: "BudgetItem",
      entityId: id,
      details: { type: item.type, title: item.title, amount: item.amount },
    });
  }

  revalidateAll();
}

/* ---------- Керуючий: розділи ---------- */

export async function addGroupAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const admin = await requireAdmin();
  const parsed = groupSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return invalid(parsed.error, formData);
  }

  await connectDB();

  try {
    const group = await CategoryGroup.create({
      name: parsed.data.name,
      icon: parsed.data.icon,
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
  } catch (error) {
    if (isDuplicateError(error)) {
      return { error: "Такий розділ уже є", values: getFormValues(formData) };
    }

    throw error;
  }

  revalidateAll();

  return { success: true };
}

export async function updateGroupAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const admin = await requireAdmin();
  const parsed = groupUpdateSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return invalid(parsed.error, formData);
  }

  const { id, name, icon } = parsed.data;

  await connectDB();

  try {
    const group = await CategoryGroup.findOneAndUpdate(
      { _id: id, familyId: toId(admin.familyId) },
      // Без іконки поле видаляється з документа
      icon
        ? { $set: { name, icon, updatedBy: admin.userId } }
        : { $set: { name, updatedBy: admin.userId }, $unset: { icon: 1 } },
    );

    if (group) {
      await writeAudit({
        actor: admin,
        action: "group.update",
        entity: "CategoryGroup",
        entityId: id,
        details: { from: group.name, to: name, icon },
      });
    }
  } catch (error) {
    if (isDuplicateError(error)) {
      return { error: "Такий розділ уже є", values: getFormValues(formData) };
    }

    throw error;
  }

  revalidateAll();

  return { success: true };
}

// Категорії без витрат видаляються, використані ховаються разом із розділом
export async function removeGroupAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = getId(formData);

  if (!id) {
    return;
  }

  await connectDB();

  const familyId = toId(admin.familyId);
  const group = await CategoryGroup.findOne({ _id: id, familyId });

  if (!group) {
    return;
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

  const hasUsed = usedIds.length > 0;

  if (hasUsed) {
    await Category.updateMany(
      { familyId, _id: { $in: usedIds.map(toId) } },
      { isHidden: true, updatedBy: admin.userId },
    );

    group.isHidden = true;
    group.updatedBy = admin.userId;
    await group.save();
  } else {
    await group.deleteOne();
    // Підрозділи без розділу не мають сенсу
    await CategorySubgroup.deleteMany({ familyId, groupId: group._id });
  }

  await writeAudit({
    actor: admin,
    action: hasUsed ? "group.hide" : "group.delete",
    entity: "CategoryGroup",
    entityId: id,
    details: { name: group.name },
  });

  revalidateAll();
}

export async function restoreGroupAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = getId(formData);

  if (!id) {
    return;
  }

  await connectDB();

  const group = await CategoryGroup.findOneAndUpdate(
    { _id: id, familyId: toId(admin.familyId) },
    { isHidden: false, updatedBy: admin.userId },
  );

  if (group) {
    await writeAudit({
      actor: admin,
      action: "group.restore",
      entity: "CategoryGroup",
      entityId: id,
      details: { name: group.name },
    });
  }

  revalidateAll();
}

/* ---------- Керуючий: категорії ---------- */

export async function addCategoryAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const admin = await requireAdmin();
  const parsed = categorySchema.safeParse(Object.fromEntries(formData));
  const subgroupParsed = optionalObjectIdSchema.safeParse(
    formData.get("subgroupId"),
  );

  if (!parsed.success) {
    return invalid(parsed.error, formData);
  }

  if (!subgroupParsed.success) {
    return { error: "Підрозділ не знайдено", values: getFormValues(formData) };
  }

  await connectDB();

  const familyId = toId(admin.familyId);
  const group = await CategoryGroup.findOne({
    _id: parsed.data.groupId,
    familyId,
    isHidden: false,
  });

  if (!group) {
    return { error: "Розділ не знайдено", values: getFormValues(formData) };
  }

  const subgroupId = await resolveSubgroupId(
    familyId,
    group._id,
    subgroupParsed.data,
  );

  if (subgroupId === undefined) {
    return { error: "Підрозділ не знайдено", values: getFormValues(formData) };
  }

  try {
    const category = await Category.create({
      name: parsed.data.name,
      groupId: group._id,
      subgroupId,
      familyId,
      createdBy: admin.userId,
      updatedBy: admin.userId,
    });

    await writeAudit({
      actor: admin,
      action: "category.create",
      entity: "Category",
      entityId: category._id.toString(),
      details: {
        name: category.name,
        group: group.name,
        subgroupId: subgroupId?.toString() ?? null,
      },
    });
  } catch (error) {
    if (isDuplicateError(error)) {
      return { error: "Така категорія вже є", values: getFormValues(formData) };
    }

    throw error;
  }

  revalidateAll();

  return { success: true };
}
export async function renameCategoryAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const admin = await requireAdmin();
  const parsed = renameSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return invalid(parsed.error, formData);
  }

  await connectDB();

  try {
    const category = await Category.findOneAndUpdate(
      { _id: parsed.data.id, familyId: toId(admin.familyId) },
      { name: parsed.data.name, updatedBy: admin.userId },
    );

    if (category) {
      await writeAudit({
        actor: admin,
        action: "category.rename",
        entity: "Category",
        entityId: parsed.data.id,
        details: { from: category.name, to: parsed.data.name },
      });
    }
  } catch (error) {
    if (isDuplicateError(error)) {
      return { error: "Така категорія вже є", values: getFormValues(formData) };
    }

    throw error;
  }

  revalidateAll();

  return { success: true };
}

// Не використана категорія видаляється, використана — ховається
export async function removeCategoryAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = getId(formData);

  if (!id) {
    return;
  }

  await connectDB();

  const familyId = toId(admin.familyId);
  const category = await Category.findOne({ _id: id, familyId });

  if (!category) {
    return;
  }

  const isUsed = await Expense.exists({ familyId, categoryId: category._id });

  if (isUsed) {
    category.isHidden = true;
    category.updatedBy = admin.userId;
    await category.save();
  } else {
    await category.deleteOne();
  }

  await writeAudit({
    actor: admin,
    action: isUsed ? "category.hide" : "category.delete",
    entity: "Category",
    entityId: id,
    details: { name: category.name },
  });

  revalidateAll();
}

export async function restoreCategoryAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = getId(formData);

  if (!id) {
    return;
  }

  await connectDB();

  const familyId = toId(admin.familyId);
  const category = await Category.findOneAndUpdate(
    { _id: id, familyId },
    { isHidden: false, updatedBy: admin.userId },
  );

  if (category) {
    // Категорія в прихованому розділі була б невидимою
    await CategoryGroup.updateOne(
      { _id: category.groupId, familyId },
      { isHidden: false },
    );

    // Так само з підрозділом: інакше категорія лишилась би невидимою
    if (category.subgroupId) {
      await CategorySubgroup.updateOne(
        { _id: category.subgroupId, familyId },
        { isHidden: false },
      );
    }

    await writeAudit({
      actor: admin,
      action: "category.restore",
      entity: "Category",
      entityId: id,
      details: { name: category.name },
    });
  }

  revalidateAll();
}

/* ---------- Керуючий: підрозділи ---------- */

export async function addSubgroupAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const admin = await requireAdmin();
  const parsed = subgroupSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return invalid(parsed.error, formData);
  }

  await connectDB();

  const familyId = toId(admin.familyId);
  const group = await CategoryGroup.findOne({
    _id: parsed.data.groupId,
    familyId,
    isHidden: false,
  });

  if (!group) {
    return { error: "Розділ не знайдено", values: getFormValues(formData) };
  }

  try {
    const subgroup = await CategorySubgroup.create({
      name: parsed.data.name,
      groupId: group._id,
      familyId,
      createdBy: admin.userId,
      updatedBy: admin.userId,
    });

    await writeAudit({
      actor: admin,
      action: "subgroup.create",
      entity: "CategorySubgroup",
      entityId: subgroup._id.toString(),
      details: { name: subgroup.name, group: group.name },
    });
  } catch (error) {
    if (isDuplicateError(error)) {
      return {
        error: "Такий підрозділ уже є в цьому розділі",
        values: getFormValues(formData),
      };
    }

    throw error;
  }

  revalidateAll();

  return { success: true };
}

export async function renameSubgroupAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const admin = await requireAdmin();
  const parsed = renameSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return invalid(parsed.error, formData);
  }

  await connectDB();

  try {
    const subgroup = await CategorySubgroup.findOneAndUpdate(
      { _id: parsed.data.id, familyId: toId(admin.familyId) },
      { name: parsed.data.name, updatedBy: admin.userId },
    );

    if (subgroup) {
      await writeAudit({
        actor: admin,
        action: "subgroup.rename",
        entity: "CategorySubgroup",
        entityId: parsed.data.id,
        details: { from: subgroup.name, to: parsed.data.name },
      });
    }
  } catch (error) {
    if (isDuplicateError(error)) {
      return {
        error: "Такий підрозділ уже є в цьому розділі",
        values: getFormValues(formData),
      };
    }

    throw error;
  }

  revalidateAll();

  return { success: true };
}

async function setSubgroupHidden(
  formData: FormData,
  isHidden: boolean,
): Promise<void> {
  const admin = await requireAdmin();
  const id = getId(formData);

  if (!id) {
    return;
  }

  await connectDB();

  const subgroup = await CategorySubgroup.findOneAndUpdate(
    { _id: id, familyId: toId(admin.familyId) },
    { isHidden, updatedBy: admin.userId },
  );

  if (subgroup) {
    await writeAudit({
      actor: admin,
      action: isHidden ? "subgroup.hide" : "subgroup.restore",
      entity: "CategorySubgroup",
      entityId: id,
      details: { name: subgroup.name },
    });
  }

  revalidateAll();
}

// Приховує підрозділ у виборі категорії; історія й статистика не змінюються
export async function hideSubgroupAction(formData: FormData): Promise<void> {
  await setSubgroupHidden(formData, true);
}

export async function restoreSubgroupAction(formData: FormData): Promise<void> {
  await setSubgroupHidden(formData, false);
}

// Категорії переходять у розділ, витрати не зачіпаються
export async function removeSubgroupAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = getId(formData);

  if (!id) {
    return;
  }

  await connectDB();

  const familyId = toId(admin.familyId);
  const subgroup = await CategorySubgroup.findOneAndDelete({
    _id: id,
    familyId,
  });

  if (!subgroup) {
    return;
  }

  const moved = await Category.updateMany(
    { familyId, subgroupId: subgroup._id },
    { subgroupId: null, updatedBy: admin.userId },
  );

  await writeAudit({
    actor: admin,
    action: "subgroup.delete",
    entity: "CategorySubgroup",
    entityId: id,
    details: { name: subgroup.name, movedCategories: moved.modifiedCount },
  });

  revalidateAll();
}

// Перенесення категорії в підрозділ або назад у розділ, лише в межах свого розділу
export async function moveCategoryAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const parsed = categoryPlacementSchema.safeParse(
    Object.fromEntries(formData),
  );

  if (!parsed.success) {
    return;
  }

  await connectDB();

  const familyId = toId(admin.familyId);
  const category = await Category.findOne({ _id: parsed.data.id, familyId });

  if (!category) {
    return;
  }

  const subgroupId = await resolveSubgroupId(
    familyId,
    category.groupId,
    parsed.data.subgroupId,
  );

  if (subgroupId === undefined) {
    return;
  }

  const from = category.subgroupId?.toString() ?? null;

  category.subgroupId = subgroupId;
  category.updatedBy = admin.userId;
  await category.save();

  await writeAudit({
    actor: admin,
    action: "category.move",
    entity: "Category",
    entityId: parsed.data.id,
    details: {
      name: category.name,
      from,
      to: subgroupId?.toString() ?? null,
    },
  });

  revalidateAll();
}

/* ---------- Учасники ---------- */

async function reviewMember(
  formData: FormData,
  status: "active" | "rejected",
): Promise<void> {
  const admin = await requireAdmin();
  const id = getId(formData);

  if (!id) {
    return;
  }

  await connectDB();

  // Обробляємо лише заявки в очікуванні
  const member = await Member.findOneAndUpdate(
    { _id: id, familyId: toId(admin.familyId), status: "pending" },
    { status, reviewedBy: admin.userId },
  );

  if (member) {
    await writeAudit({
      actor: admin,
      action: status === "active" ? "member.approve" : "member.reject",
      entity: "Member",
      entityId: id,
      details: { displayName: member.displayName },
    });
  }

  revalidateAll();
}

export async function approveMemberAction(formData: FormData): Promise<void> {
  await reviewMember(formData, "active");
}

export async function rejectMemberAction(formData: FormData): Promise<void> {
  await reviewMember(formData, "rejected");
}

// Права керуючого видає й знімає лише глава сім’ї
export async function setMemberRoleAction(formData: FormData): Promise<void> {
  const owner = await requireOwner();
  const parsed = memberRoleSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return;
  }

  await connectDB();

  const member = await Member.findOneAndUpdate(
    {
      _id: parsed.data.id,
      familyId: toId(owner.familyId),
      status: "active",
      role: { $ne: "owner" },
    },
    { role: parsed.data.role },
  );

  if (member) {
    await writeAudit({
      actor: owner,
      action: "member.setRole",
      entity: "Member",
      entityId: parsed.data.id,
      details: {
        displayName: member.displayName,
        from: member.role,
        to: parsed.data.role,
      },
    });
  }

  revalidateAll();
}

export async function updateBudgetItemAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const owner = await requireOwner();
  const parsed = budgetItemUpdateSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return invalid(parsed.error, formData);
  }

  const { id, title, amount } = parsed.data;

  await connectDB();

  // Спочатку фіксуємо минулі періоди зі старою сумою
  await closePastPeriods(owner.familyId);

  // Фільтр по familyId не дає змінити чужий запис; повертається стара версія
  const previous = await BudgetItem.findOneAndUpdate(
    { _id: id, familyId: toId(owner.familyId) },
    { title, amount, updatedBy: owner.userId },
  );

  if (previous) {
    await writeAudit({
      actor: owner,
      action: "budgetItem.update",
      entity: "BudgetItem",
      entityId: id,
      details: {
        type: previous.type,
        from: { title: previous.title, amount: previous.amount },
        to: { title, amount },
      },
    });
  }

  revalidateAll();

  return { success: true };
}

// Підрозділ має бути з тієї ж сім’ї й того ж розділу; null — «без підрозділу»
async function resolveSubgroupId(
  familyId: Types.ObjectId,
  groupId: Types.ObjectId,
  subgroupId: string | null,
): Promise<Types.ObjectId | null | undefined> {
  if (!subgroupId) {
    return null;
  }

  const subgroup = await CategorySubgroup.findOne({
    _id: subgroupId,
    familyId,
    groupId,
    isHidden: false,
  })
    .select("_id")
    .lean();

  // undefined: підрозділ передано, але він не підходить
  return subgroup?._id;
}
