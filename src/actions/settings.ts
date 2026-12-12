"use server";

import { revalidatePath } from "next/cache";
import { Types } from "mongoose";
import { z } from "zod";
import { writeAudit } from "@/lib/audit";
import { connectDB } from "@/lib/db";
import { getFormValues, type FormState } from "@/lib/form-state";
import { requireAdmin, requireOwner, requireUser } from "@/lib/session";
import {
  budgetItemSchema,
  categorySchema,
  displayNameSchema,
  groupSchema,
  memberRoleSchema,
  objectIdSchema,
  renameSchema,
  groupUpdateSchema,
  budgetItemUpdateSchema,
} from "@/lib/validations/budget";
import { Category } from "@/models/Category";
import { CategoryGroup } from "@/models/CategoryGroup";
import { Expense } from "@/models/Expense";
import { isDuplicateError } from "@/lib/mongo-errors";
import { reviewMember, type MemberDecision } from "@/services/members";
import { updateDisplayName } from "@/services/profile";
import {
  addBudgetItem,
  deleteBudgetItem,
  regenerateFamilyCode,
  setMemberRole,
  updateBudgetItem,
  updatePreviousItem,
} from "@/services/settings";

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

  await updateDisplayName(user, parsed.data.displayName);

  revalidateAll();

  return { success: true };
}

/* ---------- Глава сім’ї: доходи, постійні витрати ---------- */

export async function regenerateInviteCodeAction(): Promise<void> {
  const owner = await requireOwner();

  await regenerateFamilyCode(owner);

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

  const { type, title, amount } = parsed.data;

  await addBudgetItem(owner, type, { title, amount });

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

  await deleteBudgetItem(owner, id);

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
    const category = await Category.create({
      name: parsed.data.name,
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

/* ---------- Учасники ---------- */

async function reviewMemberForm(
  formData: FormData,
  status: MemberDecision,
): Promise<void> {
  const admin = await requireAdmin();
  const id = getId(formData);

  if (!id) {
    return;
  }

  // Логіка спільна з мобільним API
  const result = await reviewMember(admin, id, status);

  if (result.ok) {
    revalidateAll();
  }
}

export async function approveMemberAction(formData: FormData): Promise<void> {
  await reviewMemberForm(formData, "active");
}

export async function rejectMemberAction(formData: FormData): Promise<void> {
  await reviewMemberForm(formData, "rejected");
}

// Права керуючого видає й знімає лише глава сім’ї
export async function setMemberRoleAction(formData: FormData): Promise<void> {
  const owner = await requireOwner();
  const parsed = memberRoleSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return;
  }

  await setMemberRole(owner, parsed.data.id, parsed.data.role);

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

  await updateBudgetItem(owner, id, { title, amount });

  revalidateAll();

  return { success: true };
}

// Постійна стаття попереднього місяця: змінюється знімок, а не сама стаття
export async function updatePreviousItemAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const owner = await requireOwner();
  const parsed = budgetItemUpdateSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return invalid(parsed.error, formData);
  }

  const { id, title, amount } = parsed.data;
  const result = await updatePreviousItem(owner, id, { title, amount });

  if (!result.ok) {
    return {
      error: "Статтю попереднього місяця не знайдено",
      values: getFormValues(formData),
    };
  }

  revalidateAll();

  return { success: true };
}
