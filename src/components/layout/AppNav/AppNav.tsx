"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  Banknote,
  CalendarDays,
  CirclePlus,
  House,
  Menu,
  type LucideIcon,
} from "lucide-react";
import RefreshOnReturn from "@/components/layout/RefreshOnReturn/RefreshOnReturn";
import styles from "./AppNav.module.css";

type NavItem = {
  href: string;
  key: "home" | "expenses" | "income" | "month" | "menu";
  icon: LucideIcon;
  // Інші сторінки, на яких підсвічується ця вкладка
  also?: string[];
};

// Ті самі 5 вкладок, що в мобільному застосунку
const items: NavItem[] = [
  { href: "/", key: "home", icon: House, also: ["/statistics"] },
  { href: "/expenses", key: "expenses", icon: CirclePlus },
  { href: "/income", key: "income", icon: Banknote },
  { href: "/month", key: "month", icon: CalendarDays },
  {
    href: "/menu",
    key: "menu",
    icon: Menu,
    also: ["/settings", "/profile", "/guide"],
  },
];

const isInside = (pathname: string, href: string): boolean =>
  pathname === href || pathname.startsWith(`${href}/`);

const isActive = (pathname: string, item: NavItem): boolean =>
  (item.href === "/" ? pathname === "/" : isInside(pathname, item.href)) ||
  (item.also ?? []).some((route) => isInside(pathname, route));

// На телефоні — панель знизу, як у застосунку; від 768px — верхня панель з назвою
export default function AppNav() {
  const t = useTranslations("nav");
  const pathname = usePathname();

  // Навігація лише на сторінках застосунку: на вході, реєстрації й документах її немає
  if (!items.some((item) => isActive(pathname, item))) {
    return null;
  }

  return (
    // data-app-nav вмикає відступ для панелі в globals.css
    <nav className={styles.nav} aria-label={t("label")} data-app-nav>
      <RefreshOnReturn />

      <Link href="/" className={styles.brand} aria-label="Family Budget">
        <Image
          src="/icon-192.png"
          alt=""
          width={28}
          height={28}
          className={styles.logo}
        />
        <span className={styles.brandText}>Family Budget</span>
      </Link>

      <div className={styles.tabs}>
        {items.map((item) => {
          const Icon = item.icon;
          const active = isActive(pathname, item);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={styles.link}
              aria-current={active ? "page" : undefined}
            >
              <Icon size={24} aria-hidden="true" />
              <span className={styles.label}>{t(item.key)}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
