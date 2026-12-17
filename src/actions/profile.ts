"use server";

import { revalidatePath } from "next/cache";
import { getTranslations } from "next-intl/server";
import type { FormState } from "@/lib/form-state";
import { requireUser } from "@/lib/session";
import { avatarFileSchema, presetSchema } from "@/lib/validations/avatar";
import {
  removeAvatar,
  setPresetAvatar,
  uploadAvatar,
} from "@/services/profile";
import { translateMessage } from "@/lib/field-errors";

const revalidate = (): void => {
  revalidatePath("/", "layout");
};

export async function setPresetAvatarAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const parsed = presetSchema.safeParse(formData.get("preset"));

  if (!parsed.success) {
    return;
  }

  await setPresetAvatar(user, parsed.data);
  revalidate();
}

export async function uploadAvatarAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();
  const parsed = avatarFileSchema.safeParse(formData.get("avatar"));

  if (!parsed.success) {
    return { error: await translateMessage(parsed.error.issues[0].message) };
  }

  // Ліміт, розмір, справжній тип файлу й завантаження — у сервісі, спільному з API
  const result = await uploadAvatar(
    user,
    Buffer.from(await parsed.data.arrayBuffer()),
  );

  if (!result.ok) {
    const t = await getTranslations("errors");

    return { error: t(result.code) };
  }

  revalidate();

  return {};
}

export async function removeAvatarAction(): Promise<void> {
  const user = await requireUser();

  await removeAvatar(user);
  revalidate();
}
