import { redirect } from "next/navigation";

// Налаштування розділені на окремі сторінки в меню, як у застосунку
export default function SettingsPage() {
  redirect("/menu");
}
