import Image from "next/image";
import type { CSSProperties } from "react";
import styles from "./Avatar.module.css";

type AvatarProps = {
  name: string;
  src?: string | null;
  size?: number;
};

export default function Avatar({ name, src, size = 32 }: AvatarProps) {
  const style = { "--avatar-size": `${size}px` } as CSSProperties;

  return (
    <span className={styles.avatar} style={style} aria-hidden="true">
      {src ? (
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
