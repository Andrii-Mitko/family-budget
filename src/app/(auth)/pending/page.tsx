import type { Metadata } from "next";
import { redirect } from "next/navigation";
import LogoutButton from "@/components/forms/LogoutButton/LogoutButton";
import { getCurrentUser } from "@/lib/session";
import styles from "../layout.module.css";

export const metadata: Metadata = { title: "Очікування — Family Budget" };

export default async function PendingPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  if (user.status === "active") {
    redirect("/");
  }

  const isRejected = user.status === "rejected";

  return (
    <>
      <h1 className={styles.title}>
        {isRejected ? "Заявку відхилено" : "Очікуємо підтвердження"}
      </h1>

      <p className={styles.text}>
        {isRejected
          ? "Адміністратор сім’ї відхилив вашу заявку."
          : "Адміністратор сім’ї має підтвердити вашу заявку. Після цього відкриється доступ до бюджету."}
      </p>

      <LogoutButton />
    </>
  );
}
