import { useSyncExternalStore } from "react";
import { getToast, subscribeToast } from "@/lib/toast";

// Поточне повідомлення з lib/toast; на сервері його немає
export function useToast(): string | null {
  return useSyncExternalStore(subscribeToast, getToast, () => null);
}
