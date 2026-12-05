import { z } from "zod";

export const HOME_VIEW_COOKIE = "home-view";

export const homeViewSchema = z.enum(["limit", "remaining"]);
export type HomeView = z.infer<typeof homeViewSchema>;

// Невалідне або відсутнє значення — показуємо ліміт
export const parseHomeView = (value: string | undefined): HomeView => {
  const parsed = homeViewSchema.safeParse(value);
  return parsed.success ? parsed.data : "limit";
};
