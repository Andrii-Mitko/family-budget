import type { ReactNode, Ref } from "react";
import { ChevronLeft } from "lucide-react";
import GroupIcon from "@/components/ui/GroupIcon/GroupIcon";
import styles from "./StepHeader.module.css";

type StepHeaderProps = {
  title: ReactNode;
  // Іконка розділу перед назвою; undefined — без іконки
  icon?: string | null;
  // Без onBack кнопки «Назад» немає (перший крок)
  onBack?: () => void;
  backLabel: string;
  headingRef?: Ref<HTMLHeadingElement>;
};

// Заголовок кроку: кругла кнопка «Назад» і назва, як шапка в застосунку.
// Лише для клієнтських компонентів: onBack — функція
export default function StepHeader({
  title,
  icon,
  onBack,
  backLabel,
  headingRef,
}: StepHeaderProps) {
  return (
    <div className={styles.header}>
      {onBack && (
        <button
          type="button"
          className={styles.back}
          aria-label={backLabel}
          onClick={onBack}
        >
          <ChevronLeft size={22} aria-hidden="true" />
        </button>
      )}
      <h2 ref={headingRef} className={styles.title} tabIndex={-1}>
        {icon !== undefined && (
          <GroupIcon icon={icon} size={20} className={styles.icon} />
        )}
        {title}
      </h2>
    </div>
  );
}
