"use client";

import { useEffect } from "react";

export default function ServiceWorkerRegistration() {
  useEffect(() => {
    if (
      process.env.NODE_ENV !== "production" ||
      !("serviceWorker" in navigator)
    ) {
      return;
    }

    let registration: ServiceWorkerRegistration | undefined;

    // Перевіряємо нову версію, коли користувач повертається в застосунок
    const checkUpdate = (): void => {
      if (document.visibilityState === "visible") {
        void registration?.update();
      }
    };

    navigator.serviceWorker
      .register("/sw.js", { scope: "/" })
      .then((value) => {
        registration = value;
        document.addEventListener("visibilitychange", checkUpdate);
      })
      .catch((error: unknown) => {
        console.error("Service Worker registration failed:", error);
      });

    return () => document.removeEventListener("visibilitychange", checkUpdate);
  }, []);

  return null;
}
