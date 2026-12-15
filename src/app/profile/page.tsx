import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { updateDisplayNameAction } from "@/actions/settings";
import ActionForm from "@/components/forms/ActionForm/ActionForm";
import AvatarPicker from "@/components/forms/AvatarPicker/AvatarPicker";
import { LanguageForm } from "@/components/forms/LanguageForm/LanguageForm";
import PageHeader from "@/components/layout/PageHeader/PageHeader";
import Avatar from "@/components/ui/Avatar/Avatar";
import Card from "@/components/ui/Card/Card";
import { requireUser } from "@/lib/session";
import styles from "./page.module.css";

// Заголовок вкладки теж залежить від мови
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("profile");

  return { title: `${t("metaTitle")} — Family Budget` };
}

// Профіль як у застосунку: аватар і пошта зверху, картки аватара, імені й мови,
// внизу — видалення акаунта
export default async function ProfilePage() {
  const [t, tc, user] = await Promise.all([
    getTranslations("profile"),
    getTranslations("common"),
    requireUser(),
  ]);

  return (
    <main className={styles.main}>
      <div className={`container ${styles.content}`}>
        <PageHeader
          title={t("title")}
          back={{ href: "/menu", label: tc("backMenu") }}
        />

        <header className={styles.header}>
          <Avatar name={user.displayName} src={user.avatar} size={88} />
          <p className={styles.email}>{user.email}</p>
        </header>

        <div className={styles.cards}>
          <Card title={t("avatar")}>
            <AvatarPicker name={user.displayName} avatar={user.avatar} />
          </Card>

          <Card title={t("name")}>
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
          </Card>

          <Card title={t("languageTitle")} description={t("languageHint")}>
            <LanguageForm />
          </Card>
        </div>

        <Link href="/profile/delete" className={styles.delete}>
          {user.role === "member" ? t("deleteAccount") : t("deleteAccounts")}
        </Link>
      </div>
    </main>
  );
}
