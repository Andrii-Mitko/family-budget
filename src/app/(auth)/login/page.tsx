import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import LoginForm from "@/components/forms/LoginForm/LoginForm";
import JsonLd from "@/components/seo/JsonLd/JsonLd";
import { getCurrentUser } from "@/lib/session";
import styles from "@/app/layout.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("meta");

  return {
    title: t("loginTitle"),
    description: t("loginDescription"),
    alternates: { canonical: "/login" },
  };
}

export default async function LoginPage() {
  const [t, tm, user] = await Promise.all([
    getTranslations("auth"),
    getTranslations("meta"),
    getCurrentUser(),
  ]);

  if (user) {
    redirect(user.status === "active" ? "/" : "/pending");
  }

  return (
    <>
      <JsonLd description={tm("description")} />

      <h1 className={styles.title}>{t("loginTitle")}</h1>

      <LoginForm />

      <p className={styles.footer}>
        {t("noAccount")}{" "}
        <Link href="/register" className={styles.link}>
          {t("signUp")}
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
