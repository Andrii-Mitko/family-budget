"use client";

import { useState, type ReactNode } from "react";
import { Pencil } from "lucide-react";
import { renameSubgroupAction } from "@/actions/settings";
import InlineForm from "@/components/forms/InlineForm/InlineForm";
import IconButton from "@/components/ui/IconButton/IconButton";
import styles from "./SubgroupCard.module.css";

type SubgroupCardProps = {
  id: string;
  name: string;
  isHidden: boolean;
  count: number;
  actions: ReactNode;
  children: ReactNode;
};

// Клієнтський лише через стан редагування назви; вміст рендерить сервер
export default function SubgroupCard({
  id,
  name,
  isHidden,
  count,
  actions,
  children,
}: SubgroupCardProps) {
  const [isEditing, setIsEditing] = useState(false);

  return (
    <li className={styles.card}>
      <div className={styles.header}>
        {isEditing ? (
          <InlineForm
            action={renameSubgroupAction}
            hidden={{ id }}
            defaultValue={name}
            label={`Назва підрозділу ${name}`}
            submitLabel="Зберегти підрозділ"
            onClose={() => setIsEditing(false)}
          />
        ) : (
          <>
            <span
              className={
                isHidden ? `${styles.title} ${styles.muted}` : styles.title
              }
            >
              {name}
            </span>

            <span className={styles.count}>{count}</span>

            <div className={styles.controls}>
              <IconButton
                label={`Перейменувати підрозділ «${name}»`}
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
      </div>

      {isHidden && <p className={styles.note}>Підрозділ прихований</p>}

      {children}
    </li>
  );
}
