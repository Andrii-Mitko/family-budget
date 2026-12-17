import { z } from "zod";
import { avatarPresetKeys } from "@/lib/avatar-presets";

export const MAX_AVATAR_SIZE = 4 * 1024 * 1024;
export const ALLOWED_AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp"];

export const presetSchema = z.enum(avatarPresetKeys);

export const avatarFileSchema = z
  .instanceof(File, { message: "validation.fileRequired" })
  .refine((file) => file.size > 0, "validation.fileRequired")
  .refine((file) => file.size <= MAX_AVATAR_SIZE, "validation.fileTooLarge")
  .refine(
    (file) => ALLOWED_AVATAR_TYPES.includes(file.type),
    "validation.fileType",
  );
