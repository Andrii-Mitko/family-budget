import { CalendarDays, ChartColumn, Plus, type LucideIcon } from "lucide-react";

export type NavigationItem = {
  title: string;
  description: string;
  href: string;
  icon: LucideIcon;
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
    title: "Витрати за місяць",
    description: "Усі записи поточного місяця по днях",
    href: "/month",
    icon: CalendarDays,
  },
  {
    title: "Статистика",
    description: "Витрати за період, категоріями та розділами",
    href: "/statistics",
    icon: ChartColumn,
  },
];
