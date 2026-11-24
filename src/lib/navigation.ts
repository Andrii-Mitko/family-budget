import { CalendarDays, ChartColumn, Plus, type LucideIcon } from "lucide-react";

export type NavigationTone = "green" | "cyan" | "orange" | "violet";

export type NavigationItem = {
  title: string;
  description: string;
  href: string;
  icon: LucideIcon;
  // Колір іконки та підсвітки картки
  tone: NavigationTone;
  badge?: number;
};

export const navigation: NavigationItem[] = [
  {
    title: "Додати витрати",
    description: "Оберіть категорію й введіть суму",
    href: "/expenses",
    icon: Plus,
    tone: "green",
  },
  {
    title: "Витрати за місяць",
    description: "Усі записи поточного місяця по днях",
    href: "/month",
    icon: CalendarDays,
    tone: "cyan",
  },
  {
    title: "Статистика",
    description: "Витрати за період, категоріями та розділами",
    href: "/statistics",
    icon: ChartColumn,
    tone: "orange",
  },
];
