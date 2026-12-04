"use server";

import type { UploadApiResponse } from "cloudinary";
import { revalidatePath } from "next/cache";
import { AVATAR_FOLDER, cloudinary } from "@/lib/cloudinary";
import { toPresetValue } from "@/lib/avatar-presets";
import { connectDB } from "@/lib/db";
import type { FormState } from "@/lib/form-state";
import { requireUser } from "@/lib/session";
import { avatarFileSchema, presetSchema } from "@/lib/validations/avatar";
import { Member } from "@/models/Member";
import { getTranslations } from "next-intl/server";
import { isRateLimited, limits } from "@/lib/rate-limit";
import { detectImageType } from "@/lib/image-signature";

const saveAvatar = async (userId: string, avatar: string | null) => {
  await connectDB();
  await Member.updateOne({ userId }, { avatar });
  revalidatePath("/", "layout");
};

export async function setPresetAvatarAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const parsed = presetSchema.safeParse(formData.get("preset"));
  if (!parsed.success) return;

  // Власне фото більше не потрібне, не лишаємо його в Cloudinary
  if (user.avatar?.startsWith("http")) {
    await cloudinary.uploader
      .destroy(`${AVATAR_FOLDER}/${user.userId}`, { invalidate: true })
      .catch(() => undefined);
  }

  await saveAvatar(user.userId, toPresetValue(parsed.data));
}

export async function uploadAvatarAction(
  _prevState: FormState,
  formData: FormData,
): Promise<FormState> {
  const user = await requireUser();

  if (await isRateLimited([limits.avatarUpload, user.userId])) {
    const t = await getTranslations("errors");
    return { error: t("tooManyRequests") };
  }

  const parsed = avatarFileSchema.safeParse(formData.get("avatar"));
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const buffer = Buffer.from(await parsed.data.arrayBuffer());

  // file.type надсилає клієнт і його можна підробити, тому дивимось на байти файлу
  if (!detectImageType(buffer)) {
    const t = await getTranslations("errors");
    return { error: t("invalidImage") };
  }

  try {
    const result = await new Promise<UploadApiResponse>((resolve, reject) => {
      cloudinary.uploader
        .upload_stream(
          {
            folder: AVATAR_FOLDER,
            public_id: user.userId,
            overwrite: true,
            invalidate: true,
            resource_type: "image",
            format: "webp",
            // Квадрат 256x256 з фокусом на обличчі
            transformation: [
              { width: 256, height: 256, crop: "fill", gravity: "face" },
            ],
          },
          (error, uploaded) =>
            error || !uploaded
              ? reject(error ?? new Error("Порожня відповідь"))
              : resolve(uploaded),
        )
        .end(buffer);
    });

    // secure_url містить version, тому після заміни кеш браузера оновлюється
    await saveAvatar(user.userId, result.secure_url);
    return {};
  } catch {
    const t = await getTranslations("errors");
    return { error: t("unknown") };
  }
}

export async function removeAvatarAction(): Promise<void> {
  const user = await requireUser();

  await cloudinary.uploader
    .destroy(`${AVATAR_FOLDER}/${user.userId}`, { invalidate: true })
    .catch(() => undefined);

  await saveAvatar(user.userId, null);
}
