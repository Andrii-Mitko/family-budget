"use client";

import { useId, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import styles from "./Section.module.css";

type SectionProps = {
  title: string;
  description?: string;
  wide?: boolean;
  defaultOpen?: boolean;
  children: ReactNode;
};

export default function Section({
  title,
  description,
  wide = false,
  defaultOpen = false,
  children,
}: SectionProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  const panelId = useId();

  return (
    <section className={`${styles.section} ${wide ? styles.wide : ""}`}>
      <h2 className={styles.heading}>
        <button
          type="button"
          className={styles.toggle}
          aria-expanded={isOpen}
          aria-controls={panelId}
          onClick={() => setIsOpen((value) => !value)}
        >
          <span className={styles.title}>{title}</span>

          <ChevronDown
            size={20}
            className={`${styles.chevron} ${isOpen ? styles.chevronOpen : ""}`}
            aria-hidden="true"
          />
        </button>
      </h2>

      <div
        id={panelId}
        className={`${styles.panel} ${isOpen ? styles.panelOpen : ""}`}
        aria-hidden={!isOpen}
        inert={!isOpen}
      >
        <div className={styles.panelInner}>
          {description && <p className={styles.description}>{description}</p>}

          {children}
        </div>
      </div>
    </section>
  );
}
