import { createElement } from "react";
import { getGroupIcon } from "@/lib/group-icons";

type GroupIconProps = {
  // Емодзі розділу з бази або null
  icon: string | null;
  size?: number;
  className?: string;
};

// Тонка лінійна іконка замість емодзі розділу. Іконки — статичні компоненти
// з lucide, лише вибираємо потрібну, тому createElement, а не змінна-компонент
export default function GroupIcon({
  icon,
  size = 20,
  className,
}: GroupIconProps) {
  return createElement(getGroupIcon(icon), {
    size,
    strokeWidth: 1.5,
    className,
    "aria-hidden": true,
  });
}
