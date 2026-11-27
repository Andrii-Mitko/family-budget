import { CalendarDays, ChartColumn, Plus, type LucideIcon } from "lucide-react";

export type NavigationTone = "green" | "cyan" | "orange" | "violet";

// Ключі з messages → home.nav
export type NavigationKey = "expenses" | "month" | "statistics";

// Дані для меню: без текстів, вони беруться з messages
export type NavigationItem = {
  key: NavigationKey;
  href: string;
  icon: LucideIcon;
  // Колір іконки та підсвітки картки
  tone: NavigationTone;
  badge?: number;
};

// Те, що отримує сама картка
export type NavigationCardProps = Omit<NavigationItem, "key"> & {
  title: string;
  description: string;
};

export const navigation: NavigationItem[] = [
  { key: "expenses", href: "/expenses", icon: Plus, tone: "green" },
  { key: "month", href: "/month", icon: CalendarDays, tone: "cyan" },
  {
    key: "statistics",
    href: "/statistics",
    icon: ChartColumn,
    tone: "orange",
  },
];
