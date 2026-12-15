import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import PageHeader from "@/components/layout/PageHeader/PageHeader";
import { getSettingsData } from "@/lib/data/settings";
import { canManageSettings, canRemoveMember } from "@/lib/permissions";
import { requireUser } from "@/lib/session";
import DeleteFlow from "./_components/DeleteFlow/DeleteFlow";
import styles from "./page.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("profile");

  return { title: `${t("deleteAccounts")} — Family Budget` };
}

// Видалення як у застосунку: глава — сім'я або учасник, керуючий — свій акаунт
// або член сім'ї, учасник — лише свій акаунт
export default async function DeleteAccountPage() {
  const [t, ts, user] = await Promise.all([
    getTranslations("profile"),
    getTranslations("settings"),
    requireUser(),
  ]);
  const canManage = canManageSettings(user.role);
  const isOwner = user.role === "owner";

  // Список учасників потрібен лише тим, хто може видаляти інших
  const members = canManage ? (await getSettingsData(user)).members : [];
  const candidates = members
    .filter((member) => canRemoveMember(user.role, member.role))
    .map((member) => ({
      id: member.id,
      name: member.displayName,
      hint: [
        ts(`roles.${member.role}`),
        member.status === "pending"
          ? t("deleteFlow.statusPending")
          : member.status === "rejected"
            ? t("deleteFlow.statusRejected")
            : null,
      ]
        .filter(Boolean)
        .join(" · "),
    }));

  return (
    <main className={styles.main}>
      <div className={`container ${styles.content}`}>
        <PageHeader
          title={
            user.role === "member" ? t("deleteAccount") : t("deleteAccounts")
          }
          back={{ href: "/profile", label: t("title") }}
        />

        <DeleteFlow
          isOwner={isOwner}
          canManage={canManage}
          candidates={candidates}
        />
      </div>
    </main>
  );
}
