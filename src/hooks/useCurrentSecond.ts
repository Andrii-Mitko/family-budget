import { useSyncExternalStore } from "react";
import { getCurrentSecond } from "@/lib/new-year";

const SECOND_MS = 1000;

// Будить рівно на початку секунди й коли людина повертається на вкладку
function subscribe(onChange: () => void): () => void {
  let timer = 0;

  const schedule = () => {
    timer = window.setTimeout(
      () => {
        onChange();
        schedule();
      },
      SECOND_MS - (Date.now() % SECOND_MS),
    );
  };

  schedule();
  document.addEventListener("visibilitychange", onChange);

  return () => {
    window.clearTimeout(timer);
    document.removeEventListener("visibilitychange", onChange);
  };
}

// initialSecond — секунда на сервері, щоб перший показ збігся з його HTML
export const useCurrentSecond = (initialSecond: number): number =>
  useSyncExternalStore(subscribe, getCurrentSecond, () => initialSecond);
