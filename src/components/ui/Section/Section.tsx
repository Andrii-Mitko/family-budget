import type { ReactNode } from "react";
import styles from "./Section.module.css";

type SectionProps = {
  title: string;
  description?: string;
  wide?: boolean;
  children: ReactNode;
};

export default function Section({
  title,
  description,
  wide = false,
  children,
}: SectionProps) {
  return (
    <section
      className={wide ? `${styles.section} ${styles.wide}` : styles.section}
    >
      <h2 className={styles.title}>{title}</h2>
      {description && <p className={styles.description}>{description}</p>}
      {children}
    </section>
  );
}
