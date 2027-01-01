"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getTodayIso } from "@/lib/format";

const FRESH_MS = 60_000;

// Телефон після розблокування ще кілька секунд може бути без мережі
const RETRY_DELAYS_MS = [1_000, 3_000, 10_000];

// Без зв'язку router.refresh() перезавантажує всю сторінку, і введене у формі
// зникає. Тому спершу питаємо в сервера маленький файл
const isServerReachable = async (): Promise<boolean> => {
  try {
    const response = await fetch("/favicon.svg", {
      method: "HEAD",
      cache: "no-store",
    });

    return response.ok;
  } catch {
    return false;
  }
};

// Нічого не малює: коли людина повертається на вкладку, оновлює дані сторінки,
// якщо їм понад хвилину або вже настав інший день
export default function RefreshOnReturn() {
  const router = useRouter();

  useEffect(() => {
    let freshAt = Date.now();
    let freshDate = getTodayIso();
    let timer = 0;
    // Нове повернення скасовує спроби від попереднього
    let run = 0;

    const refresh = async (currentRun: number, attempt: number) => {
      const isReachable = await isServerReachable();

      if (currentRun !== run) {
        return;
      }

      if (isReachable) {
        freshAt = Date.now();
        freshDate = getTodayIso();
        router.refresh();
        return;
      }

      const delay = RETRY_DELAYS_MS[attempt];

      if (delay !== undefined) {
        timer = window.setTimeout(
          () => void refresh(currentRun, attempt + 1),
          delay,
        );
      }
    };

    const handleReturn = () => {
      run += 1;
      window.clearTimeout(timer);

      const isStale =
        Date.now() - freshAt >= FRESH_MS || getTodayIso() !== freshDate;

      if (document.visibilityState === "visible" && isStale) {
        void refresh(run, 0);
      }
    };

    document.addEventListener("visibilitychange", handleReturn);
    window.addEventListener("online", handleReturn);

    return () => {
      run += 1;
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", handleReturn);
      window.removeEventListener("online", handleReturn);
    };
  }, [router]);

  return null;
}
