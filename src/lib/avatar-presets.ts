import { Bird, Cat, Dog, Fish, Rabbit, Squirrel, Turtle } from "lucide-react";

// Назви для людей — у перекладах profile.avatars
export const avatarPresets = {
  cat: { icon: Cat, color: "#c8a27c" },
  dog: { icon: Dog, color: "#8fa6c1" },
  bird: { icon: Bird, color: "#9db89a" },
  fish: { icon: Fish, color: "#86b5b0" },
  rabbit: { icon: Rabbit, color: "#c9a0a0" },
  squirrel: { icon: Squirrel, color: "#d4c4a0" },
  turtle: { icon: Turtle, color: "#a79cc0" },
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
