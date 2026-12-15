import Link from "next/link";
import { ChevronRight, type LucideIcon } from "lucide-react";
import type { CSSProperties } from "react";
import styles from "./ActionRow.module.css";

type ActionRowProps = {
  href: string;
  title: string;
  description: string;
  icon: LucideIcon;
  // Колір іконки; фон під нею той самий, але прозорий
  tint?: string;
  // Число в кружечку, наприклад нові заявки
  badge?: number;
  // page — сторінка сайту, download — файл (експорт CSV),
  // external — інший сайт у новій вкладці
  kind?: "page" | "download" | "external";
};

// Рядок списку дій: іконка, назва, підказка, стрілка. Головна й меню
export default function ActionRow({
  href,
  title,
  description,
  icon: Icon,
  tint = "var(--color-accent)",
  badge,
  kind = "page",
}: ActionRowProps) {
  const style = { "--tint": tint } as CSSProperties;

  const content = (
    <>
      <span className={styles.icon} aria-hidden="true">
        <Icon size={22} />
      </span>

      <span className={styles.text}>
        <span className={styles.title}>{title}</span>
        <span className={styles.description}>{description}</span>
      </span>

      {badge !== undefined && badge > 0 && (
        <span className={styles.badge}>{badge}</span>
      )}

      <ChevronRight className={styles.chevron} size={20} aria-hidden="true" />
    </>
  );

  return (
    <li>
      {kind === "page" ? (
        <Link href={href} className={styles.row} style={style}>
          {content}
        </Link>
      ) : (
        <a
          href={href}
          className={styles.row}
          style={style}
          download={kind === "download" ? true : undefined}
          target={kind === "external" ? "_blank" : undefined}
          rel={kind === "external" ? "noopener noreferrer" : undefined}
        >
          {content}
        </a>
      )}
    </li>
  );
}
