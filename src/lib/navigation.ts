import {
  CalendarDays,
  ChartColumn,
  Plus,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export type NavigationTone = "green" | "cyan" | "orange" | "violet";

// Ключі з messages → home.nav
export type NavigationKey =
  | "expenses"
  | "month"
  | "statisticsExpenses"
  | "incomeAdd"
  | "incomeMonth"
  | "statisticsIncome";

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

export type NavigationColumn = {
  // Ключ із messages → home.columns
  id: "expenses" | "income";
  items: NavigationItem[];
};

export const navigationColumns: NavigationColumn[] = [
  {
    id: "expenses",
    items: [
      { key: "expenses", href: "/expenses", icon: Plus, tone: "green" },
      { key: "month", href: "/month", icon: CalendarDays, tone: "cyan" },
      {
        key: "statisticsExpenses",
        href: "/statistics#expenses",
        icon: ChartColumn,
        tone: "orange",
      },
    ],
  },
  {
    id: "income",
    items: [
      { key: "incomeAdd", href: "/income", icon: Wallet, tone: "violet" },
      {
        key: "incomeMonth",
        href: "/income/month",
        icon: CalendarDays,
        tone: "cyan",
      },
      {
        key: "statisticsIncome",
        href: "/statistics#income",
        icon: ChartColumn,
        tone: "orange",
      },
    ],
  },
];
