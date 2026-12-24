import type { CSSProperties } from "react";
import { useTranslations } from "next-intl";
import GroupIcon from "@/components/ui/GroupIcon/GroupIcon";
import type { PickerGroup } from "@/lib/data/expenses";
import { getCategoryPreview } from "@/lib/expense-steps";
import styles from "./GroupGrid.module.css";

type GroupGridProps = {
  // Лише розділи з категоріями
  groups: PickerGroup[];
  // Частота категорій для підпису; порожньо — перші за списком
  categoryUses: Record<string, number>;
  // Розділ поточної категорії під час редагування
  selectedId?: string;
  onSelect: (group: PickerGroup) => void;
  // Вужча сітка у вікні: завжди по дві плитки
  compact?: boolean;
};

// Розділи плиткою: іконка в обводці кольору розділу (як у статистиці), назва
// й найчастіші категорії дрібним текстом.
// Той самий вигляд у додаванні й редагуванні. Лише для клієнтських компонентів
export default function GroupGrid({
  groups,
  categoryUses,
  selectedId,
  onSelect,
  compact = false,
}: GroupGridProps) {
  const t = useTranslations("expenses");

  return (
    <div className={compact ? `${styles.grid} ${styles.compact}` : styles.grid}>
      {groups.map((group) => {
        const preview = getCategoryPreview(group, categoryUses);
        const isSelected = group.id === selectedId;

        return (
          <button
            key={group.id}
            type="button"
            className={
              isSelected ? `${styles.group} ${styles.selected}` : styles.group
            }
            style={{ "--tone": group.color } as CSSProperties}
            aria-current={isSelected ? "true" : undefined}
            onClick={() => onSelect(group)}
          >
            <span className={styles.icon}>
              <GroupIcon icon={group.icon} size={20} />
            </span>
            <span className={styles.name}>{group.name}</span>
            <span className={styles.categories}>
              {preview.names.join(", ")}
              {preview.more > 0 &&
                `\u00a0· ${t("moreCategories", { count: preview.more })}`}
            </span>
          </button>
        );
      })}
    </div>
  );
}
