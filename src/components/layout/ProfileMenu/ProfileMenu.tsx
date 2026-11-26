"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import styles from "./ProfileMenu.module.css";

type ProfileMenuProps = {
  displayName: string;
  children: ReactNode;
  footer?: ReactNode;
};

export default function ProfileMenu({
  displayName,
  children,
  footer,
}: ProfileMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  // Закриваємо меню при кліку поза ним та по Escape
  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div className={styles.root} ref={rootRef}>
      <button
        type="button"
        className={styles.trigger}
        aria-expanded={isOpen}
        aria-controls={menuId}
        aria-haspopup="true"
        onClick={() => setIsOpen((prev) => !prev)}
      >
        <span className={styles.avatar} aria-hidden="true">
          {displayName.trim().charAt(0).toUpperCase()}
        </span>

        <span className={styles.name}>{displayName}</span>

        <ChevronDown
          className={styles.chevron}
          data-open={isOpen}
          size={16}
          aria-hidden="true"
        />
      </button>

      {isOpen && (
        <div className={styles.menu} id={menuId}>
          <p className={styles.menuTitle}>Налаштування профілю</p>
          {children}

          {footer && <div className={styles.footer}>{footer}</div>}
        </div>
      )}
    </div>
  );
}
