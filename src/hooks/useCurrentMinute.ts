import { useSyncExternalStore } from "react";
import { getCurrentMinute } from "@/lib/new-year";

const MINUTE_MS = 60_000;

// Будить рівно на початку хвилини й коли людина повертається на вкладку
function subscribe(onChange: () => void): () => void {
  let timer = 0;

  const schedule = () => {
    timer = window.setTimeout(
      () => {
        onChange();
        schedule();
      },
      MINUTE_MS - (Date.now() % MINUTE_MS),
    );
  };

  schedule();
  document.addEventListener("visibilitychange", onChange);

  return () => {
    window.clearTimeout(timer);
    document.removeEventListener("visibilitychange", onChange);
  };
}

// initialMinute — хвилина на сервері, щоб перший показ збігся з його HTML
export const useCurrentMinute = (initialMinute: number): number =>
  useSyncExternalStore(subscribe, getCurrentMinute, () => initialMinute);
