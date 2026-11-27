import Link from "next/link";
import { ArrowRight } from "lucide-react";
import styles from "./NavigationCard.module.css";
import type { NavigationCardProps } from "@/lib/navigation";

export default function NavigationCard({
  title,
  description,
  href,
  icon: Icon,
  tone,
  badge,
}: NavigationCardProps) {
  return (
    <Link href={href} className={styles.link} data-tone={tone}>
      <span className={styles.icon} aria-hidden="true">
        <Icon size={24} />
      </span>

      <span className={styles.content}>
        <span className={styles.title}>{title}</span>
        <span className={styles.description}>{description}</span>
      </span>

      {badge ? (
        <span className={styles.badge} aria-label={`Нових заявок: ${badge}`}>
          {badge}
        </span>
      ) : null}

      <ArrowRight className={styles.arrow} size={20} aria-hidden="true" />
    </Link>
  );
}
