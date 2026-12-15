import type { CSSProperties } from "react";
import type { PickerGroup } from "@/lib/data/expenses";
import { getGroupColor } from "@/lib/group-colors";
import styles from "./CategoryPicker.module.css";

type CategoryPickerProps = {
  groups: PickerGroup[];
  // Обрана категорія після помилки збереження
  defaultValue?: string;
};

// Розділ — картка з кольоровою назвою, категорії — рівна сітка по три.
// Це радіокнопки з name="categoryId", тож вибір іде у форму без JavaScript
export default function CategoryPicker({
  groups,
  defaultValue,
}: CategoryPickerProps) {
  const visible = groups.filter((group) => group.categories.length > 0);

  return (
    <div className={styles.groups}>
      {visible.map((group, index) => (
        <fieldset
          key={group.id}
          className={styles.group}
          style={{ "--tone": getGroupColor(index) } as CSSProperties}
        >
          <legend className={styles.groupTitle}>
            <span className={styles.groupIcon} aria-hidden="true">
              {group.icon ?? "📁"}
            </span>
            {group.name}
          </legend>

          <div className={styles.tiles}>
            {group.categories.map((category) => (
              <label key={category.id} className={styles.tile}>
                <input
                  className={styles.radio}
                  type="radio"
                  name="categoryId"
                  value={category.id}
                  defaultChecked={category.id === defaultValue}
                  required
                />
                <span className={styles.tileText}>{category.name}</span>
              </label>
            ))}
          </div>
        </fieldset>
      ))}
    </div>
  );
}
