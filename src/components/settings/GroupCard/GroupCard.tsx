"use client";

import { useId, useState, type ReactNode } from "react";
import { ChevronDown, Pencil } from "lucide-react";
import { updateGroupAction } from "@/actions/settings";
import IconPicker from "@/components/forms/IconPicker/IconPicker";
import InlineForm from "@/components/forms/InlineForm/InlineForm";
import IconButton from "@/components/ui/IconButton/IconButton";
import styles from "./GroupCard.module.css";

type GroupCardProps = {
  id: string;
  name: string;
  icon: string | null;
  isHidden: boolean;
  count: number;
  actions: ReactNode;
  children: ReactNode;
};

export default function GroupCard({
  id,
  name,
  icon,
  isHidden,
  count,
  actions,
  children,
}: GroupCardProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const panelId = useId();

  return (
    <article className={styles.card}>
      <header className={styles.header}>
        {isEditing ? (
          <InlineForm
            action={updateGroupAction}
            hidden={{ id }}
            defaultValue={name}
            label={`Назва розділу ${name}`}
            submitLabel="Зберегти розділ"
            onClose={() => setIsEditing(false)}
          >
            <IconPicker defaultValue={icon ?? ""} />
          </InlineForm>
        ) : (
          <>
            <button
              type="button"
              className={styles.toggle}
              aria-expanded={isOpen}
              aria-controls={panelId}
              onClick={() => setIsOpen((value) => !value)}
            >
              <ChevronDown
                size={20}
                className={`${styles.chevron} ${
                  isOpen ? styles.chevronOpen : ""
                }`}
                aria-hidden="true"
              />

              {icon && (
                <span className={styles.icon} aria-hidden="true">
                  {icon}
                </span>
              )}

              <span
                className={`${styles.title} ${isHidden ? styles.muted : ""}`}
              >
                {name}
              </span>

              <span className={styles.count}>{count}</span>
            </button>

            <div className={styles.controls}>
              <IconButton
                label={`Редагувати розділ «${name}»`}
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
      </header>

      {isHidden && <p className={styles.note}>Розділ прихований</p>}

      <div
        id={panelId}
        className={`${styles.body} ${isOpen ? styles.bodyOpen : ""}`}
        aria-hidden={!isOpen}
        inert={!isOpen}
      >
        <div className={styles.bodyInner}>{children}</div>
      </div>
    </article>
  );
}
