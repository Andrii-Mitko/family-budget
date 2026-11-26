import Image from "next/image";
import type { CSSProperties } from "react";
import { avatarPresets, parsePresetKey } from "@/lib/avatar-presets";
import styles from "./Avatar.module.css";

type AvatarProps = {
  name: string;
  // "preset:cat" або URL фото
  src?: string | null;
  size?: number;
};

export default function Avatar({ name, src, size = 32 }: AvatarProps) {
  const presetKey = parsePresetKey(src);
  const preset = presetKey ? avatarPresets[presetKey] : null;

  const style = {
    "--avatar-size": `${size}px`,
    ...(preset && { backgroundColor: preset.color }),
  } as CSSProperties;

  return (
    <span className={styles.avatar} style={style} aria-hidden="true">
      {preset ? (
        <preset.icon size={Math.round(size * 0.6)} />
      ) : src ? (
        <Image
          className={styles.image}
          src={src}
          alt=""
          width={size}
          height={size}
          unoptimized
        />
      ) : (
        name.trim().charAt(0).toUpperCase()
      )}
    </span>
  );
}
