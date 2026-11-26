import { Bird, Cat, Dog, Fish, Rabbit, Squirrel, Turtle } from "lucide-react";

export const avatarPresets = {
  cat: { icon: Cat, color: "#f59e0b", label: "Кіт" },
  dog: { icon: Dog, color: "#3b82f6", label: "Пес" },
  bird: { icon: Bird, color: "#10b981", label: "Пташка" },
  fish: { icon: Fish, color: "#06b6d4", label: "Рибка" },
  rabbit: { icon: Rabbit, color: "#ec4899", label: "Кролик" },
  squirrel: { icon: Squirrel, color: "#f97316", label: "Білка" },
  turtle: { icon: Turtle, color: "#84cc16", label: "Черепаха" },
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
