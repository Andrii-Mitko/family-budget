"use client";

import { useState, type ReactNode } from "react";
import { SlidersHorizontal } from "lucide-react";
import Sheet from "@/components/ui/Sheet/Sheet";
import styles from "./FilterBar.module.css";

type FilterSheetProps = {
  label: string;
  // Скільки фільтрів уже вибрано
  count: number;
  closeLabel: string;
  // Форма фільтра, зібрана на сервері
  children: ReactNode;
};

// Кнопка фільтра й вікно з вибором; після "Показати" вікно закривається
export default function FilterSheet({
  label,
  count,
  closeLabel,
  children,
}: FilterSheetProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        className={styles.button}
        data-active={count > 0}
        onClick={() => setIsOpen(true)}
      >
        <SlidersHorizontal size={18} aria-hidden="true" />
        {count > 0 ? `${label} · ${count}` : label}
      </button>

      <Sheet
        open={isOpen}
        onClose={() => setIsOpen(false)}
        title={label}
        closeLabel={closeLabel}
      >
        <div onSubmitCapture={() => setIsOpen(false)}>{children}</div>
      </Sheet>
    </>
  );
}
