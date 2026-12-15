import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import {
  approveMemberAction,
  regenerateInviteCodeAction,
  rejectMemberAction,
  setMemberRoleAction,
} from "@/actions/settings";
import IdForm from "@/components/forms/IdForm/IdForm";
import PageHeader from "@/components/layout/PageHeader/PageHeader";
import ShareCodeButton from "@/components/settings/ShareCodeButton/ShareCodeButton";
import Card from "@/components/ui/Card/Card";
import RowList from "@/components/ui/RowList/RowList";
import { getSettingsData } from "@/lib/data/settings";
import { formatInviteCode } from "@/lib/invite-code";
import { canManageAdmins, canManageSettings } from "@/lib/permissions";
import { requireUser } from "@/lib/session";
import styles from "./page.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("settings");

  return { title: `${t("pages.members")} — Family Budget` };
}

// Заявки, учасники з ролями й код запрошення, як у застосунку; для глави й керуючих
export default async function MembersPage() {
  const [t, tc, user] = await Promise.all([
    getTranslations("settings"),
    getTranslations("common"),
    requireUser(),
  ]);

  if (!canManageSettings(user.role)) {
    redirect("/menu");
  }

  const data = await getSettingsData(user);
  const isOwner = canManageAdmins(user.role);

  const pending = data.members.filter((member) => member.status === "pending");
  const active = data.members.filter((member) => member.status === "active");
  const code = data.inviteCode ? formatInviteCode(data.inviteCode) : null;

  return (
    <>
      <PageHeader
        title={t("pages.members")}
        back={{ href: "/menu", label: tc("backMenu") }}
      />

      {/* Від 1024px — учасники ліворуч, запрошення праворуч */}
      <div className={styles.columns}>
        <div className={styles.column}>
          {/* Нові заявки першими: їх треба розглянути */}
          {pending.length > 0 && (
            <Card title={t("requests")}>
              <RowList>
                {pending.map((member) => (
                  <li key={member.id} className={styles.row}>
                    <span className={styles.name}>{member.displayName}</span>

                    <div className={styles.buttons}>
                      <IdForm
                        action={rejectMemberAction}
                        id={member.id}
                        label={t("reject")}
                        variant="secondary"
                        confirm={{
                          title: t("rejectTitle"),
                          text: member.displayName,
                          confirm: t("reject"),
                          cancel: tc("cancel"),
                        }}
                      />
                      <IdForm
                        action={approveMemberAction}
                        id={member.id}
                        label={t("approve")}
                        variant="primary"
                      />
                    </div>
                  </li>
                ))}
              </RowList>
            </Card>
          )}

          <Card title={t("members")}>
            <RowList>
              {active.map((member) => (
                <li key={member.id} className={styles.row}>
                  <div className={styles.info}>
                    <span className={styles.name}>{member.displayName}</span>
                    <span className={styles.role}>
                      {t(`roles.${member.role}`)}
                    </span>
                  </div>

                  {isOwner && member.role !== "owner" && (
                    <IdForm
                      action={setMemberRoleAction}
                      id={member.id}
                      hidden={{
                        role: member.role === "admin" ? "member" : "admin",
                      }}
                      label={
                        member.role === "admin"
                          ? t("revokeRights")
                          : t("makeAdmin")
                      }
                    />
                  )}
                </li>
              ))}
            </RowList>
          </Card>
        </div>

        {code && (
          <Card title={t("inviteTitle")} description={t("invite.hint")}>
            <p className={styles.code}>{code}</p>

            <ShareCodeButton
              message={t("invite.shareMessage", { code })}
              shareLabel={t("invite.share")}
              copiedLabel={t("invite.copied")}
            />

            {isOwner && (
              <div className={styles.regenerate}>
                <IdForm
                  action={regenerateInviteCodeAction}
                  id="invite"
                  label={t("regenerateCode")}
                  confirm={{
                    title: t("invite.regenerateTitle"),
                    text: t("invite.regenerateText"),
                    confirm: t("invite.regenerate"),
                    cancel: tc("cancel"),
                  }}
                />
              </div>
            )}
          </Card>
        )}
      </div>
    </>
  );
}
