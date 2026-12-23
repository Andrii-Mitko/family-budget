"use client";

import { useToast } from "@/hooks/useToast";
import styles from "./Toast.module.css";

// Одна на весь сайт (у layout). Область role="status" є завжди,
// щоб читачі екрана озвучили нове повідомлення
export default function Toast() {
  const message = useToast();

  return (
    <div className={styles.region} role="status" aria-live="polite">
      {message && <p className={styles.toast}>{message}</p>}
    </div>
  );
}
