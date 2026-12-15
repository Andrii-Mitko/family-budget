import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import ResetPasswordForm from "@/components/forms/ResetPasswordForm/ResetPasswordForm";
import styles from "@/app/layout.module.css";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

type ResetPasswordPageProps = {
  searchParams: Promise<{ token?: string; error?: string }>;
};

export default async function ResetPasswordPage({
  searchParams,
}: ResetPasswordPageProps) {
  const [{ token, error }, t] = await Promise.all([
    searchParams,
    getTranslations("auth"),
  ]);

  // Better Auth додає error=INVALID_TOKEN, якщо посилання застаріло
  if (!token || error) {
    return (
      <>
        <h1 className={styles.title}>{t("invalidLinkTitle")}</h1>
        <p className={styles.text}>{t("invalidLinkText")}</p>
        <p className={styles.footer}>
          <Link href="/forgot-password" className={styles.link}>
            {t("requestNewLink")}
          </Link>
        </p>
      </>
    );
  }

  return (
    <>
      <h1 className={styles.title}>{t("resetTitle")}</h1>
      <ResetPasswordForm token={token} />
    </>
  );
}
