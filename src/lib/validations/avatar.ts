import { z } from "zod";
import { avatarPresetKeys } from "@/lib/avatar-presets";

export const MAX_AVATAR_SIZE = 4 * 1024 * 1024;
export const ALLOWED_AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp"];

export const presetSchema = z.enum(avatarPresetKeys);

export const avatarFileSchema = z
  .instanceof(File, { message: "Оберіть файл" })
  .refine((file) => file.size > 0, "Оберіть файл")
  .refine((file) => file.size <= MAX_AVATAR_SIZE, "Файл більший за 4 МБ")
  .refine(
    (file) => ALLOWED_AVATAR_TYPES.includes(file.type),
    "Дозволені формати: JPG, PNG, WebP",
  );
