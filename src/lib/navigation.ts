import { ChartColumn, Plus, Settings, type LucideIcon } from "lucide-react";

export type NavigationItem = {
  title: string;
  description: string;
  href: string;
  icon: LucideIcon;
  // Лічильник на картці (наприклад, нові заявки)
  badge?: number;
};

export const navigation: NavigationItem[] = [
  {
    title: "Додати витрати",
    description: "Оберіть категорію й введіть суму",
    href: "/expenses",
    icon: Plus,
  },
  {
    title: "Статистика",
    description: "Витрати за період, категоріями та розділами",
    href: "/statistics",
    icon: ChartColumn,
  },
  {
    title: "Налаштування",
    description: "Профіль, категорії, період",
    href: "/settings",
    icon: Settings,
  },
];
