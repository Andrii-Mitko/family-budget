import { getTranslations } from "next-intl/server";
import { LanguageForm } from "@/components/forms/LanguageForm/LanguageForm";
import styles from "@/app/layout.module.css";

// Екрани входу як у застосунку: назва зверху, форма, перемикач мови внизу
export default async function AuthLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const t = await getTranslations("auth");

  return (
    <main className={styles.main}>
      <div className={styles.card}>
        <p className={styles.brand}>{t("brand")}</p>
        {children}
      </div>

      <div className={styles.language} aria-label={t("language")}>
        <LanguageForm />
      </div>
    </main>
  );
}
