"use client";

import { useState, type ReactNode } from "react";
import { Pencil } from "lucide-react";
import { renameCategoryAction } from "@/actions/settings";
import InlineForm from "@/components/forms/InlineForm/InlineForm";
import IconButton from "@/components/ui/IconButton/IconButton";
import styles from "./CategoryRow.module.css";

type CategoryRowProps = {
  id: string;
  name: string;
  isHidden: boolean;
  // Кнопки видалення чи приховування, зібрані на сервері
  actions: ReactNode;
};

export default function CategoryRow({
  id,
  name,
  isHidden,
  actions,
}: CategoryRowProps) {
  const [isEditing, setIsEditing] = useState(false);

  return (
    <li className={styles.row}>
      {isEditing ? (
        <InlineForm
          action={renameCategoryAction}
          hidden={{ id }}
          defaultValue={name}
          label={`Назва категорії ${name}`}
          submitLabel="Зберегти категорію"
          onClose={() => setIsEditing(false)}
        />
      ) : (
        <>
          <button
            type="button"
            className={
              isHidden ? `${styles.name} ${styles.muted}` : styles.name
            }
            title="Натисніть, щоб змінити назву"
            onClick={() => setIsEditing(true)}
          >
            {name}
          </button>

          {isHidden && <span className={styles.badge}>Прихована</span>}

          <div className={styles.controls}>
            <IconButton
              label={`Редагувати категорію «${name}»`}
              variant="ghost"
              size="sm"
              onClick={() => setIsEditing(true)}
            >
              <Pencil size={16} aria-hidden="true" />
            </IconButton>

            {actions}
          </div>
        </>
      )}
    </li>
  );
}
