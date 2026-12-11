import "server-only";
import type { UploadApiResponse } from "cloudinary";
import { Types } from "mongoose";
import { writeAudit } from "@/lib/audit";
import { toPresetValue, type AvatarPresetKey } from "@/lib/avatar-presets";
import { AVATAR_FOLDER, cloudinary } from "@/lib/cloudinary";
import { connectDB } from "@/lib/db";
import { detectImageType } from "@/lib/image-signature";
import { isRateLimited, limits } from "@/lib/rate-limit";
import type { CurrentUser } from "@/lib/session";
import { MAX_AVATAR_SIZE } from "@/lib/validations/avatar";
import { Expense } from "@/models/Expense";
import { Member } from "@/models/Member";

export type AvatarErrorCode =
  | "tooManyRequests"
  | "fileTooLarge"
  | "invalidImage"
  | "unknown";

export type AvatarResult =
  | { ok: true; avatar: string | null }
  | { ok: false; code: AvatarErrorCode };

const saveAvatar = async (
  userId: string,
  avatar: string | null,
): Promise<void> => {
  await connectDB();
  await Member.updateOne({ userId }, { avatar });
};

// Фото з Cloudinary лежить за userId, тож видаляємо його за тим самим шляхом
const destroyPhoto = async (userId: string): Promise<void> => {
  await cloudinary.uploader
    .destroy(`${AVATAR_FOLDER}/${userId}`, { invalidate: true })
    .catch(() => undefined);
};

export async function updateDisplayName(
  user: CurrentUser,
  displayName: string,
): Promise<void> {
  await connectDB();

  await Member.updateOne({ userId: user.userId }, { displayName });

  // Автор у вже внесених витратах теж отримує нове ім’я
  await Expense.updateMany(
    { familyId: new Types.ObjectId(user.familyId), createdBy: user.userId },
    { createdByName: displayName },
  );

  await writeAudit({
    actor: user,
    action: "member.rename",
    entity: "Member",
    entityId: user.userId,
    details: { from: user.displayName, to: displayName },
  });
}

export async function setPresetAvatar(
  user: CurrentUser,
  preset: AvatarPresetKey,
): Promise<AvatarResult> {
  // Власне фото більше не потрібне, не лишаємо його в Cloudinary
  if (user.avatar?.startsWith("http")) {
    await destroyPhoto(user.userId);
  }

  const avatar = toPresetValue(preset);

  await saveAvatar(user.userId, avatar);

  return { ok: true, avatar };
}

export async function uploadAvatar(
  user: CurrentUser,
  bytes: Buffer,
): Promise<AvatarResult> {
  if (await isRateLimited([limits.avatarUpload, user.userId])) {
    return { ok: false, code: "tooManyRequests" };
  }

  if (bytes.length === 0 || bytes.length > MAX_AVATAR_SIZE) {
    return { ok: false, code: "fileTooLarge" };
  }

  // Тип файлу від клієнта можна підробити, тому дивимось на самі байти
  if (!detectImageType(bytes)) {
    return { ok: false, code: "invalidImage" };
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
        .end(bytes);
    });

    // secure_url містить version, тому після заміни кеш оновлюється
    await saveAvatar(user.userId, result.secure_url);

    return { ok: true, avatar: result.secure_url };
  } catch (error) {
    console.error("Не вдалося завантажити аватар", error);

    return { ok: false, code: "unknown" };
  }
}

export async function removeAvatar(user: CurrentUser): Promise<void> {
  await destroyPhoto(user.userId);
  await saveAvatar(user.userId, null);
}
