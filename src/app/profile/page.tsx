import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { updateDisplayNameAction } from "@/actions/settings";
import ActionForm from "@/components/forms/ActionForm/ActionForm";
import AvatarPicker from "@/components/forms/AvatarPicker/AvatarPicker";
import { LanguageForm } from "@/components/forms/LanguageForm/LanguageForm";
import LogoutButton from "@/components/forms/LogoutButton/LogoutButton";
import PageHeader from "@/components/layout/PageHeader/PageHeader";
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
  const [t, tc, user] = await Promise.all([
    getTranslations("profile"),
    getTranslations("common"),
    requireUser(),
  ]);

  return (
    <main className={styles.main}>
      <div className="container">
        <PageHeader
          title={t("title")}
          back={{ href: "/menu", label: tc("backMenu") }}
        />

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
