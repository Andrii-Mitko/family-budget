import { Bird, Cat, Dog, Fish, Rabbit, Squirrel, Turtle } from "lucide-react";

// Назви для людей — у перекладах profile.avatars
export const avatarPresets = {
  cat: { icon: Cat, color: "#f59e0b" },
  dog: { icon: Dog, color: "#3b82f6" },
  bird: { icon: Bird, color: "#10b981" },
  fish: { icon: Fish, color: "#06b6d4" },
  rabbit: { icon: Rabbit, color: "#ec4899" },
  squirrel: { icon: Squirrel, color: "#f97316" },
  turtle: { icon: Turtle, color: "#84cc16" },
} as const;

export type AvatarPresetKey = keyof typeof avatarPresets;

export const avatarPresetKeys = Object.keys(avatarPresets) as [
  AvatarPresetKey,
  ...AvatarPresetKey[],
];

const PRESET_PREFIX = "preset:";

export const toPresetValue = (key: AvatarPresetKey): string =>
  `${PRESET_PREFIX}${key}`;

export const parsePresetKey = (
  value?: string | null,
): AvatarPresetKey | null => {
  if (!value?.startsWith(PRESET_PREFIX)) return null;
  const key = value.slice(PRESET_PREFIX.length);
  return key in avatarPresets ? (key as AvatarPresetKey) : null;
};
