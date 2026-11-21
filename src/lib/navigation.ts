import {
  ChartColumn,
  Receipt,
  Settings,
  ShoppingCart,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export type NavigationItem = {
  title: string;
  description: string;
  href: string;
  icon: LucideIcon;
};

export const navigation: NavigationItem[] = [
  {
    title: "Доходи",
    description: "Заплановані надходження",
    href: "/income",
    icon: Wallet,
  },
  {
    title: "Постійні витрати",
    description: "Обов’язкові щомісячні платежі",
    href: "/fixed-expenses",
    icon: Receipt,
  },
  {
    title: "Щоденні витрати",
    description: "Облік повсякденних покупок",
    href: "/expenses",
    icon: ShoppingCart,
  },
  {
    title: "Загальний бюджет",
    description: "Огляд фінансових показників за місяць",
    href: "/budget",
    icon: ChartColumn,
  },
];

export const settingsLink: NavigationItem = {
  title: "Налаштування",
  description: "Період, доходи, категорії, учасники",
  href: "/settings",
  icon: Settings,
};
