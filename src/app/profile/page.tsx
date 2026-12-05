import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { updateDisplayNameAction } from "@/actions/settings";
import ActionForm from "@/components/forms/ActionForm/ActionForm";
import AvatarPicker from "@/components/forms/AvatarPicker/AvatarPicker";
import { LanguageForm } from "@/components/forms/LanguageForm/LanguageForm";
import LogoutButton from "@/components/forms/LogoutButton/LogoutButton";
import Header from "@/components/layout/Header/Header";
import Section from "@/components/ui/Section/Section";
import { requireUser } from "@/lib/session";
import { canManageAdmins } from "@/lib/permissions";
import DeleteAccountForm from "./_components/DeleteAccountForm/DeleteAccountForm";
import styles from "./page.module.css";

// Заголовок вкладки теж залежить від мови
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("profile");

  return { title: `${t("metaTitle")} — Family Budget` };
}

export default async function ProfilePage() {
  // Незалежні запити виконуються паралельно
  const [t, user] = await Promise.all([
    getTranslations("profile"),
    requireUser(),
  ]);

  return (
    <main className={styles.main}>
      <div className="container">
        <Header displayName={user.displayName} />

        <Link href="/" className={styles.back}>
          {t("back")}
        </Link>

        <h1 className={styles.title}>{t("title")}</h1>

        <div className={styles.grid}>
          <Section title={t("avatar")} wide>
            <AvatarPicker name={user.displayName} avatar={user.avatar} />
          </Section>

          <Section title={t("name")}>
            <ActionForm
              action={updateDisplayNameAction}
              fields={[
                {
                  name: "displayName",
                  label: t("nameLabel"),
                  defaultValue: user.displayName,
                  autoComplete: "name",
                  maxLength: 50,
                },
              ]}
              submitLabel={t("saveName")}
              variant="primary"
            />
          </Section>

          <Section title={t("languageTitle")}>
            <LanguageForm />
          </Section>

          <Section title={t("account")}>
            <LogoutButton />
          </Section>

          <DeleteAccountForm isOwner={canManageAdmins(user.role)} />
        </div>
      </div>
    </main>
  );
}
