import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import LogoutButton from "@/components/forms/LogoutButton/LogoutButton";
import { getCurrentUser } from "@/lib/session";
import styles from "../layout.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("pending");

  return { title: `${t("metaTitle")} — Family Budget` };
}

export default async function PendingPage() {
  const [t, ta, user] = await Promise.all([
    getTranslations("pending"),
    getTranslations("auth"),
    getCurrentUser(),
  ]);

  if (!user) {
    redirect("/login");
  }

  if (user.status === "active") {
    redirect("/");
  }

  const key = user.status === "rejected" ? "rejected" : "waiting";

  return (
    <main className={styles.main}>
      <div className={styles.card}>
        <p className={styles.brand}>{ta("brand")}</p>
        <h1 className={styles.title}>{t(`${key}Title`)}</h1>
        <p className={styles.text}>{t(`${key}Text`)}</p>
        <LogoutButton />
      </div>
    </main>
  );
}
