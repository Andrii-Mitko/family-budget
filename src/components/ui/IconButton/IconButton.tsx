import type { ComponentPropsWithoutRef, ReactNode } from "react";
import styles from "./IconButton.module.css";

type IconButtonProps = ComponentPropsWithoutRef<"button"> & {
  // Текст для скринридерів і підказки при наведенні
  label: string;
  variant?: "default" | "primary" | "danger" | "ghost";
  size?: "md" | "sm";
  children: ReactNode;
};

export default function IconButton({
  label,
  variant = "default",
  size = "md",
  className,
  children,
  ...props
}: IconButtonProps) {
  const classes = [styles.button, styles[variant], styles[size], className]
    .filter(Boolean)
    .join(" ");

  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={classes}
      {...props}
    >
      {children}
    </button>
  );
}
