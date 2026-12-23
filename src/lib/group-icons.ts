import {
  Bus,
  Car,
  Fish,
  Folder,
  Gamepad2,
  Gift,
  GraduationCap,
  House,
  Lightbulb,
  PawPrint,
  Pill,
  Shirt,
  ShoppingCart,
  Smartphone,
  SprayCan,
  Utensils,
  Wallet,
  Wrench,
  type LucideIcon,
} from "lucide-react";

// У базі розділ зберігає емодзі (так було від початку й так приймає сервер),
// а показуємо замість нього строгу лінійну іконку
export const GROUP_ICONS = [
  "🚗",
  "🛒",
  "🏠",
  "💊",
  "👕",
  "🚌",
  "🎓",
  "🎮",
  "🍕",
  "🐾",
  "🐟",
  "💡",
  "🎁",
  "🧴",
  "🔧",
  "📱",
  "💰",
] as const;

export type GroupIconKey = (typeof GROUP_ICONS)[number];

const GROUP_ICON_COMPONENTS: Record<GroupIconKey, LucideIcon> = {
  "🚗": Car,
  "🛒": ShoppingCart,
  "🏠": House,
  "💊": Pill,
  "👕": Shirt,
  "🚌": Bus,
  "🎓": GraduationCap,
  "🎮": Gamepad2,
  "🍕": Utensils,
  "🐾": PawPrint,
  "🐟": Fish,
  "💡": Lightbulb,
  "🎁": Gift,
  "🧴": SprayCan,
  "🔧": Wrench,
  "📱": Smartphone,
  "💰": Wallet,
};

const isGroupIconKey = (icon: string): icon is GroupIconKey =>
  icon in GROUP_ICON_COMPONENTS;

// Іконка розділу; без іконки або з невідомою — тека
export const getGroupIcon = (icon: string | null | undefined): LucideIcon =>
  icon && isGroupIconKey(icon) ? GROUP_ICON_COMPONENTS[icon] : Folder;
