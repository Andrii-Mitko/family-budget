import type { ReactNode } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import FilterSheet from "./FilterSheet";
import styles from "./FilterBar.module.css";

export type FilterTag = { key: string; label: string; href: string };

type FilterBarProps = {
  label: string;
  closeLabel: string;
  // Шаблон підпису для кнопки "прибрати", наприклад "Прибрати фільтр: {name}"
  removeLabel: (name: string) => string;
  tags: FilterTag[];
  form: ReactNode;
};

// Кнопка фільтра й вибране плашками: ✕ прибирає один пункт, як у застосунку
export default function FilterBar({
  label,
  closeLabel,
  removeLabel,
  tags,
  form,
}: FilterBarProps) {
  return (
    <div className={styles.bar}>
      <FilterSheet label={label} count={tags.length} closeLabel={closeLabel}>
        {form}
      </FilterSheet>

      {tags.map((tag) => (
        <Link
          key={tag.key}
          href={tag.href}
          className={styles.tag}
          aria-label={removeLabel(tag.label)}
          scroll={false}
        >
          {tag.label}
          <X size={14} aria-hidden="true" />
        </Link>
      ))}
    </div>
  );
}
