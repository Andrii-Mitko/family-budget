import {
  canManageAdmins,
  canManageSettings,
  type Role,
} from "@/lib/permissions";
import { getPeriodRange, getPreviousPeriod } from "@/lib/period";

export type EditWindow = "current" | "previous" | "closed";
export type EditDenial = "closed" | "ownerOnly" | "notAuthor";

type Editor = { userId: string; role: Role };

export function getEditWindow(date: string, today: string): EditWindow {
  if (date >= getPeriodRange(today).startDate) {
    return "current";
  }

  return date >= getPreviousPeriod(today).startDate ? "previous" : "closed";
}

// Поточний місяць: автор або керуючий. Попередній: лише глава сім’ї. Старіші: лише перегляд.
// createdBy не передаємо для нового запису
export function getEditDenial(
  editor: Editor,
  date: string,
  today: string,
  createdBy?: string,
): EditDenial | null {
  const editWindow = getEditWindow(date, today);

  if (editWindow === "closed") {
    return "closed";
  }

  if (editWindow === "previous") {
    return canManageAdmins(editor.role) ? null : "ownerOnly";
  }

  if (
    createdBy === undefined ||
    canManageSettings(editor.role) ||
    createdBy === editor.userId
  ) {
    return null;
  }

  return "notAuthor";
}

export const isPreviousPeriodDate = (date: string, today: string): boolean =>
  getEditWindow(date, today) === "previous";
