import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import AndroidAppLink from "@/components/install/AndroidAppLink/AndroidAppLink";
import InstallButton from "@/components/install/InstallButton/InstallButton";
import styles from "@/app/layout.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("install");

  return { title: `${t("metaTitle")} — Family Budget` };
}

export default async function InstallPage() {
  const t = await getTranslations("install");

  return (
    <>
      <h1 className={styles.title}>{t("title")}</h1>

      <AndroidAppLink label={t("android")} hint={t("androidHint")} />

      <p className={styles.text}>{t("pwaText")}</p>

      <InstallButton />

      <ol className={styles.steps}>
        <li>
          <strong>{t("stepAndroidLabel")}</strong> {t("stepAndroid")}
        </li>
        <li>
          <strong>{t("stepIosLabel")}</strong> {t("stepIos")}
        </li>
        <li>{t("stepMessenger")}</li>
      </ol>

      <p className={styles.footer}>
        <Link href="/login" className={styles.link}>
          {t("toLogin")}
        </Link>
      </p>
    </>
  );
}
