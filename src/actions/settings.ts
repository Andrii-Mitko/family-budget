"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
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
import {
  addCategory,
  addGroup,
  removeCategory,
  removeGroup,
  renameCategory,
  restoreCategory,
  restoreGroup,
  updateGroup,
  type CategoryErrorCode,
  type CategoryResult,
} from "@/services/categories";
import { reviewMember, type MemberDecision } from "@/services/members";
import { updateDisplayName } from "@/services/profile";
import {
  addBudgetItem,
  deleteBudgetItem,
  regenerateFamilyCode,
  setBudgetItemPaid,
  setMemberRole,
  updateBudgetItem,
  updatePreviousItem,
} from "@/services/settings";
import { translateFieldErrors } from "@/lib/field-errors";
import { getLocale, getTranslations } from "next-intl/server";
import { defaultLocale, isLocale, type Locale } from "@/i18n/config";

const revalidateAll = (): void => revalidatePath("/", "layout");

const invalid = async (
  error: z.ZodError,
  formData: FormData,
): Promise<FormState> => ({
  fieldErrors: await translateFieldErrors(error),
  values: getFormValues(formData),
});

// Дата й нагадування з форми статті. Вимкнений перемикач браузер не надсилає
const getScheduleValues = (formData: FormData) => {
  const hasDate = formData.has("hasDate");

  return {
    day: hasDate ? Number(formData.get("day")) : null,
    remindApp: hasDate && formData.has("remindApp"),
    remindEmail: hasDate && formData.has("remindEmail"),
  };
};

const getMailLocale = async (): Promise<Locale> => {
  const locale = await getLocale();

  return isLocale(locale) ? locale : defaultLocale;
};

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
    return await invalid(parsed.error, formData);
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
  const parsed = budgetItemSchema.safeParse({
    ...Object.fromEntries(formData),
    ...getScheduleValues(formData),
  });

  if (!parsed.success) {
    return await invalid(parsed.error, formData);
  }

  const { type, ...item } = parsed.data;

  await addBudgetItem(owner, type, { ...item, locale: await getMailLocale() });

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

/* ---------- Керуючий: розділи й категорії ---------- */

// Логіка спільна з мобільним API, тут лише форма й тексти помилок мовою сайту
const categoryFormState = async (
  result: CategoryResult,
  formData: FormData,
): Promise<FormState> => {
  if (!result.ok) {
    const t = await getTranslations("errors");

    return {
      error: t(result.code satisfies CategoryErrorCode),
      values: getFormValues(formData),
    };
  }

  revalidateAll();

  return { success: true };
};

export async function addGroupAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const admin = await requireAdmin();
  const parsed = groupSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return await invalid(parsed.error, formData);
  }

  return await categoryFormState(await addGroup(admin, parsed.data), formData);
}

export async function updateGroupAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const admin = await requireAdmin();
  const parsed = groupUpdateSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return await invalid(parsed.error, formData);
  }

  const { id, name, icon } = parsed.data;

  return await categoryFormState(
    await updateGroup(admin, id, { name, icon }),
    formData,
  );
}

export async function removeGroupAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = getId(formData);

  if (id && (await removeGroup(admin, id)).ok) {
    revalidateAll();
  }
}

export async function restoreGroupAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = getId(formData);

  if (id && (await restoreGroup(admin, id)).ok) {
    revalidateAll();
  }
}

export async function addCategoryAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const admin = await requireAdmin();
  const parsed = categorySchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return await invalid(parsed.error, formData);
  }

  return await categoryFormState(
    await addCategory(admin, parsed.data),
    formData,
  );
}

export async function renameCategoryAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const admin = await requireAdmin();
  const parsed = renameSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return await invalid(parsed.error, formData);
  }

  return await categoryFormState(
    await renameCategory(admin, parsed.data.id, parsed.data.name),
    formData,
  );
}

export async function removeCategoryAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = getId(formData);

  if (id && (await removeCategory(admin, id)).ok) {
    revalidateAll();
  }
}

export async function restoreCategoryAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = getId(formData);

  if (id && (await restoreCategory(admin, id)).ok) {
    revalidateAll();
  }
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
  const parsed = budgetItemUpdateSchema.safeParse({
    ...Object.fromEntries(formData),
    ...getScheduleValues(formData),
  });

  if (!parsed.success) {
    return await invalid(parsed.error, formData);
  }

  const { id, ...item } = parsed.data;

  await updateBudgetItem(owner, id, {
    ...item,
    locale: await getMailLocale(),
  });

  revalidateAll();

  return { success: true };
}

// «Сплачено» / «Отримано» в рядку статті. true — збережено
export async function setBudgetItemPaidAction(
  id: string,
  paid: boolean,
): Promise<boolean> {
  const owner = await requireOwner();
  const parsedId = objectIdSchema.safeParse(id);

  if (!parsedId.success) {
    return false;
  }

  const result = await setBudgetItemPaid(owner, parsedId.data, paid === true);

  revalidateAll();

  return result.ok;
}

// Постійна стаття попереднього місяця: змінюється знімок, а не сама стаття
export async function updatePreviousItemAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const owner = await requireOwner();
  const parsed = budgetItemUpdateSchema.safeParse(Object.fromEntries(formData));

  if (!parsed.success) {
    return await invalid(parsed.error, formData);
  }

  const { id, title, amount } = parsed.data;
  const result = await updatePreviousItem(owner, id, { title, amount });

  if (!result.ok) {
    const t = await getTranslations("errors");

    return {
      error: t("previousItemNotFound"),
      values: getFormValues(formData),
    };
  }

  revalidateAll();

  return { success: true };
}
