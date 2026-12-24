import type { CSSProperties } from "react";
import type { PickerGroup } from "@/lib/data/expenses";
import styles from "./CategoryGrid.module.css";

type Category = PickerGroup["categories"][number];

type CategoryGridProps = {
  categories: Category[];
  // Колір розділу для рамок
  color: string;
  // Поточна категорія під час редагування
  selectedId?: string;
  onSelect: (category: Category) => void;
};

// Категорії рівною сіткою по три; той самий вигляд у додаванні й редагуванні.
// Лише для клієнтських компонентів: onSelect — функція
export default function CategoryGrid({
  categories,
  color,
  selectedId,
  onSelect,
}: CategoryGridProps) {
  return (
    <div className={styles.grid} style={{ "--tone": color } as CSSProperties}>
      {categories.map((category) => {
        const isSelected = category.id === selectedId;

        return (
          <button
            key={category.id}
            type="button"
            className={
              isSelected
                ? `${styles.category} ${styles.selected}`
                : styles.category
            }
            aria-current={isSelected ? "true" : undefined}
            onClick={() => onSelect(category)}
          >
            {category.name}
          </button>
        );
      })}
    </div>
  );
}
