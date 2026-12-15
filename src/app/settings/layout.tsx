import type { ReactNode } from "react";
import styles from "./layout.module.css";

// Спільна обгортка сторінок налаштувань: відступи й вертикальний стек карток
export default function SettingsLayout({ children }: { children: ReactNode }) {
  return (
    <main className={styles.main}>
      <div className={`container ${styles.content}`}>{children}</div>
    </main>
  );
}
