import type { ReactNode } from "react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import styles from "./layout.module.css";

type LegalLayoutProps = {
  children: ReactNode;
};

export default async function LegalLayout({ children }: LegalLayoutProps) {
  const t = await getTranslations("legal");

  return (
    <main className={styles.main}>
      <div className="container">
        <nav className={styles.nav} aria-label={t("navLabel")}>
          <Link href="/" className={`${styles.item} ${styles.back}`}>
            {t("back")}
          </Link>
          <Link href="/privacy" className={styles.item}>
            {t("privacyLink")}
          </Link>
          <Link href="/terms" className={styles.item}>
            {t("termsLink")}
          </Link>
        </nav>

        {children}
      </div>
    </main>
  );
}
