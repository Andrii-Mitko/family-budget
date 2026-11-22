import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import RegisterForm from "@/components/forms/RegisterForm/RegisterForm";
import { getCurrentUser } from "@/lib/session";
import styles from "@/app/layout.module.css";

export const metadata: Metadata = { title: "Реєстрація — Family Budget" };

export default async function RegisterPage() {
  const user = await getCurrentUser();

  if (user) {
    redirect(user.status === "active" ? "/" : "/pending");
  }

  return (
    <>
      <h1 className={styles.title}>Реєстрація</h1>

      <RegisterForm />

      <p className={styles.footer}>
        Вже є акаунт?{" "}
        <Link href="/login" className={styles.link}>
          Увійти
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
