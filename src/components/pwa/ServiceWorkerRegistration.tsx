"use client";

import { useEffect } from "react";

// У режимі розробки service worker лише заважає: віддає з кешу старі скрипти
const removeDevServiceWorkers = async (): Promise<void> => {
  const registrations = await navigator.serviceWorker.getRegistrations();

  await Promise.all(
    registrations.map((registration) => registration.unregister()),
  );

  const keys = await caches.keys();

  await Promise.all(
    keys
      .filter((key) => key.startsWith("family-budget-"))
      .map((key) => caches.delete(key)),
  );
};

export default function ServiceWorkerRegistration() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) {
      return;
    }

    if (process.env.NODE_ENV !== "production") {
      void removeDevServiceWorkers();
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
