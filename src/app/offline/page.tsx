import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import styles from "./page.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("offline");

  return { title: `${t("title")} — Family Budget` };
}

export default async function OfflinePage() {
  const t = await getTranslations("offline");

  return (
    <main className={styles.main}>
      <div className={styles.card}>
        <span className={styles.icon} aria-hidden="true">
          <svg
            width="48"
            height="48"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M3 9a15 15 0 0 1 18 0" />
            <path d="M6 12a10 10 0 0 1 12 0" />
            <path d="M9.5 15.5a5 5 0 0 1 5 0" />
            <path d="M12 20h.01" />
            <path d="m3 3 18 18" />
          </svg>
        </span>

        <h1>{t("title")}</h1>

        <p>{t("text")}</p>

        <Link href="/" className={styles.button}>
          {t("retry")}
        </Link>
      </div>
    </main>
  );
}
