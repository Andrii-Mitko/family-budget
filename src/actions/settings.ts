"use server";

import { revalidatePath } from "next/cache";
import { Types } from "mongoose";
import { z } from "zod";
import { writeAudit } from "@/lib/audit";
import { connectDB } from "@/lib/db";
import { getFormValues, type FormState } from "@/lib/form-state";
import { requireAdmin, requireOwner } from "@/lib/session";
import {
  budgetItemSchema,
  categorySchema,
  memberRoleSchema,
  objectIdSchema,
  periodSchema,
} from "@/lib/validations/budget";
import { BudgetItem } from "@/models/BudgetItem";
import { Category } from "@/models/Category";
import { Expense } from "@/models/Expense";
import { Member } from "@/models/Member";
import { Period } from "@/models/Period";

const SETTINGS_PATH = "/settings";

const getId = (formData: FormData): string | null => {
  const result = objectIdSchema.safeParse(formData.get("id"));
  return result.success ? result.data : null;
};

/* ---------- Період ---------- */

export async function savePeriodAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const admin = await requireAdmin();
  const parsed = periodSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return {
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
      values: getFormValues(formData),
    };
  }

  await connectDB();

  const period = await Period.findOneAndUpdate(
    { familyId: new Types.ObjectId(admin.familyId), isActive: true },
    {
      $set: { ...parsed.data, updatedBy: admin.userId },
      $setOnInsert: { createdBy: admin.userId },
    },
    { upsert: true, returnDocument: "after" },
  );

  await writeAudit({
    actor: admin,
    action: "period.save",
    entity: "Period",
    entityId: period._id.toString(),
    details: parsed.data,
  });

  revalidatePath(SETTINGS_PATH);
  revalidatePath("/");

  return {};
}

/* ---------- Доходи й постійні витрати ---------- */

export async function addBudgetItemAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const admin = await requireAdmin();
  const parsed = budgetItemSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  await connectDB();
  const familyId = new Types.ObjectId(admin.familyId);
  const period = await Period.findOne({ familyId, isActive: true });

  if (!period) {
    return { error: "Спочатку вкажіть період" };
  }

  const item = await BudgetItem.create({
    ...parsed.data,
    familyId,
    periodId: period._id,
    createdBy: admin.userId,
    updatedBy: admin.userId,
  });

  await writeAudit({
    actor: admin,
    action: "budgetItem.create",
    entity: "BudgetItem",
    entityId: item._id.toString(),
    details: parsed.data,
  });

  revalidatePath(SETTINGS_PATH);
  revalidatePath("/");

  return {};
}

export async function deleteBudgetItemAction(
  formData: FormData,
): Promise<void> {
  const admin = await requireAdmin();
  const id = getId(formData);

  if (!id) {
    return;
  }

  await connectDB();

  // Фільтр по familyId не дає видалити чужий запис
  const item = await BudgetItem.findOneAndDelete({
    _id: id,
    familyId: new Types.ObjectId(admin.familyId),
  });

  if (item) {
    await writeAudit({
      actor: admin,
      action: "budgetItem.delete",
      entity: "BudgetItem",
      entityId: id,
      details: { type: item.type, title: item.title, amount: item.amount },
    });
  }

  revalidatePath(SETTINGS_PATH);
  revalidatePath("/");
}

/* ---------- Категорії ---------- */

export async function addCategoryAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const admin = await requireAdmin();
  const parsed = categorySchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  await connectDB();

  try {
    const category = await Category.create({
      name: parsed.data.name,
      familyId: new Types.ObjectId(admin.familyId),
      createdBy: admin.userId,
      updatedBy: admin.userId,
    });

    await writeAudit({
      actor: admin,
      action: "category.create",
      entity: "Category",
      entityId: category._id.toString(),
      details: { name: category.name },
    });
  } catch (error) {
    // 11000 — порушення унікального індексу
    if (error instanceof Error && "code" in error && error.code === 11000) {
      return { error: "Така категорія вже є" };
    }

    throw error;
  }

  revalidatePath(SETTINGS_PATH);

  return {};
}

// Не використана категорія видаляється, використана — ховається
export async function removeCategoryAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = getId(formData);

  if (!id) {
    return;
  }

  await connectDB();
  const familyId = new Types.ObjectId(admin.familyId);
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

  revalidatePath(SETTINGS_PATH);
}

export async function restoreCategoryAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = getId(formData);

  if (!id) {
    return;
  }

  await connectDB();

  const category = await Category.findOneAndUpdate(
    { _id: id, familyId: new Types.ObjectId(admin.familyId) },
    { isHidden: false, updatedBy: admin.userId },
  );

  if (category) {
    await writeAudit({
      actor: admin,
      action: "category.restore",
      entity: "Category",
      entityId: id,
      details: { name: category.name },
    });
  }

  revalidatePath(SETTINGS_PATH);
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
    {
      _id: id,
      familyId: new Types.ObjectId(admin.familyId),
      status: "pending",
    },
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

  revalidatePath(SETTINGS_PATH);
}

export async function approveMemberAction(formData: FormData): Promise<void> {
  await reviewMember(formData, "active");
}

export async function rejectMemberAction(formData: FormData): Promise<void> {
  await reviewMember(formData, "rejected");
}

// Права адміна видає й знімає лише глава сім’ї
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
      familyId: new Types.ObjectId(owner.familyId),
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

  revalidatePath(SETTINGS_PATH);
}
