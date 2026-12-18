import type { ReactNode } from "react";
import styles from "./StatusScreen.module.css";

type StatusScreenProps = {
  icon: ReactNode;
  title: string;
  text: string;
  note?: string;
  children: ReactNode;
};

// Картка посеред екрана для помилок і порожніх станів; children — кнопки
export default function StatusScreen({
  icon,
  title,
  text,
  note,
  children,
}: StatusScreenProps) {
  return (
    <main className={styles.main}>
      <div className={styles.card}>
        <span className={styles.icon} aria-hidden="true">
          {icon}
        </span>

        <h1 className={styles.title}>{title}</h1>

        <p className={styles.text}>{text}</p>

        <div className={styles.actions}>{children}</div>

        {note && <p className={styles.note}>{note}</p>}
      </div>
    </main>
  );
}
