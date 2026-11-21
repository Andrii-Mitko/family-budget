import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { NavigationItem } from "@/lib/navigation";
import styles from "./NavigationCard.module.css";

export default function NavigationCard({
  title,
  description,
  href,
  icon: Icon,
}: NavigationItem) {
  return (
    <Link href={href} className={styles.link}>
      <span className={styles.icon} aria-hidden="true">
        <Icon size={22} />
      </span>

      <span className={styles.content}>
        <span className={styles.title}>{title}</span>
        <span className={styles.description}>{description}</span>
      </span>

      <ArrowRight className={styles.arrow} size={20} aria-hidden="true" />
    </Link>
  );
}
