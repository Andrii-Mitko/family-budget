import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import ForgotPasswordForm from "@/components/forms/ForgotPasswordForm/ForgotPasswordForm";
import { redirectIfSignedIn } from "@/lib/session";
import styles from "@/app/layout.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth");

  return {
    title: `${t("forgotTitle")} — Family Budget`,
    // Службова сторінка, у пошуку не потрібна
    robots: { index: false },
  };
}

export default async function ForgotPasswordPage() {
  const [t] = await Promise.all([
    getTranslations("auth"),
    redirectIfSignedIn(),
  ]);

  return (
    <>
      <h1 className={styles.title}>{t("forgotTitle")}</h1>
      <p className={styles.footer}>{t("forgotDescription")}</p>

      <ForgotPasswordForm />

      <p className={styles.footer}>
        <Link href="/login" className={styles.link}>
          {t("backToLogin")}
        </Link>
      </p>
    </>
  );
}
