"use client";

import { useState } from "react";
import { Share2 } from "lucide-react";
import Button from "@/components/ui/Button/Button";
import styles from "./ShareCodeButton.module.css";

type ShareCodeButtonProps = {
  // Готовий текст повідомлення з кодом
  message: string;
  shareLabel: string;
  copiedLabel: string;
};

// Як "Поділитися кодом" у застосунку: меню "Поділитися" телефона,
// а де його немає (комп'ютер) — копіювання в буфер
export default function ShareCodeButton({
  message,
  shareLabel,
  copiedLabel,
}: ShareCodeButtonProps) {
  const [isCopied, setIsCopied] = useState(false);

  const share = async () => {
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ text: message });
      } catch {
        // Людина закрила меню "Поділитися": нічого робити не треба
      }

      return;
    }

    try {
      await navigator.clipboard.writeText(message);
      setIsCopied(true);
      window.setTimeout(() => setIsCopied(false), 2000);
    } catch {
      // Буфер недоступний: код усе одно видно й можна виділити вручну
    }
  };

  return (
    <Button type="button" className={styles.button} onClick={share}>
      <Share2 size={18} aria-hidden="true" />
      <span aria-live="polite">{isCopied ? copiedLabel : shareLabel}</span>
    </Button>
  );
}
