import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import LoginForm from "@/components/forms/LoginForm/LoginForm";
import { getCurrentUser } from "@/lib/session";
import styles from "@/app/layout.module.css";

export const metadata: Metadata = { title: "Вхід — Family Budget" };

export default async function LoginPage() {
  const user = await getCurrentUser();

  if (user) {
    redirect(user.status === "active" ? "/" : "/pending");
  }

  return (
    <>
      <h1 className={styles.title}>Вхід</h1>

      <LoginForm />

      <p className={styles.footer}>
        Немає акаунта?{" "}
        <Link href="/register" className={styles.link}>
          Зареєструватись
        </Link>
      </p>

      <p className={styles.footer}>
        <Link href="/install" className={styles.link}>
          Встановити застосунок
        </Link>
      </p>
    </>
  );
}
