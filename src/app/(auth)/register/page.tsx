import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import RegisterForm from "@/components/forms/RegisterForm/RegisterForm";
import { getCurrentUser } from "@/lib/session";
import styles from "@/app/layout.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");

  return {
    title: t("registerTitle"),
    description: t("registerDescription"),
    alternates: { canonical: "/register" },
  };
}

export default async function RegisterPage() {
  const [t, user] = await Promise.all([
    getTranslations("auth"),
    getCurrentUser(),
  ]);

  if (user) {
    redirect(user.status === "active" ? "/" : "/pending");
  }

  return (
    <>
      <h1 className={styles.title}>{t("registerTitle")}</h1>

      <RegisterForm />

      <p className={styles.footer}>
        {t.rich("consent", {
          terms: (chunks) => (
            <Link href="/terms" className={styles.link}>
              {chunks}
            </Link>
          ),
          privacy: (chunks) => (
            <Link href="/privacy" className={styles.link}>
              {chunks}
            </Link>
          ),
        })}
      </p>

      <p className={styles.footer}>
        {t("hasAccount")}{" "}
        <Link href="/login" className={styles.link}>
          {t("signIn")}
        </Link>
      </p>

      <p className={styles.footer}>
        <Link href="/install" className={styles.link}>
          {t("install")}
        </Link>
      </p>
    </>
  );
}
