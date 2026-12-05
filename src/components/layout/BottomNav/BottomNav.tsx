"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  CalendarDays,
  ChartColumn,
  House,
  Plus,
  User,
  Wallet,
} from "lucide-react";
import styles from "./BottomNav.module.css";

const items = [
  { href: "/", key: "home", icon: House },
  { href: "/expenses", key: "expenses", icon: Plus },
  { href: "/income", key: "income", icon: Wallet },
  { href: "/month", key: "month", icon: CalendarDays },
  { href: "/statistics", key: "statistics", icon: ChartColumn },
  { href: "/profile", key: "profile", icon: User },
] as const;

// Сторінки застосунку, де потрібна навігація
const APP_ROUTES = [
  "/expenses",
  "/income",
  "/month",
  "/statistics",
  "/settings",
  "/profile",
];

const isInside = (pathname: string, href: string): boolean =>
  pathname === href || pathname.startsWith(`${href}/`);

export default function BottomNav() {
  const t = useTranslations("nav");
  const pathname = usePathname();

  const isAppPage =
    pathname === "/" || APP_ROUTES.some((route) => isInside(pathname, route));

  if (!isAppPage) {
    return null;
  }

  return (
    // data-bottom-nav вмикає відступ у globals.css
    <nav className={styles.nav} aria-label={t("label")} data-bottom-nav>
      {items.map(({ href, key, icon: Icon }) => {
        const active =
          href === "/" ? pathname === "/" : isInside(pathname, href);

        return (
          <Link
            key={href}
            href={href}
            className={styles.link}
            aria-current={active ? "page" : undefined}
          >
            <Icon size={22} aria-hidden="true" />
            <span className={styles.label}>{t(key)}</span>
          </Link>
        );
      })}
    </nav>
  );
}
