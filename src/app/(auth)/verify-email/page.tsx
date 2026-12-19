import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { redirectIfSignedIn } from "@/lib/session";
import styles from "@/app/layout.module.css";

type VerifyEmailPageProps = {
  searchParams: Promise<{ error?: string }>;
};

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("auth");

  return {
    title: `${t("verifyTitle")} — Family Budget`,
    robots: { index: false },
  };
}

// Сюди веде реєстрація, а потім і посилання з листа: після нього сесія вже є
export default async function VerifyEmailPage({
  searchParams,
}: VerifyEmailPageProps) {
  const [{ error }, t] = await Promise.all([
    searchParams,
    getTranslations("auth"),
  ]);

  if (error) {
    return (
      <>
        <h1 className={styles.title}>{t("invalidLinkTitle")}</h1>
        <p className={styles.text}>
          {t("invalidLinkText")} {t("verifyRetry")}
        </p>
        <p className={styles.footer}>
          <Link href="/login" className={styles.link}>
            {t("goToLogin")}
          </Link>
        </p>
      </>
    );
  }

  await redirectIfSignedIn();

  return (
    <>
      <h1 className={styles.title}>{t("verifyTitle")}</h1>
      <p className={styles.text}>{t("verifyText")}</p>
      <p className={styles.footer}>{t("verifyHint")}</p>
      <p className={styles.footer}>
        <Link href="/login" className={styles.link}>
          {t("goToLogin")}
        </Link>
      </p>
    </>
  );
}
