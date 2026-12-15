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
import Button from "@/components/ui/Button/Button";
import Card from "@/components/ui/Card/Card";
import ItemRow from "@/components/ui/ItemRow/ItemRow";
import { getSettingsData } from "@/lib/data/settings";
import { formatInviteCode } from "@/lib/invite-code";
import { canManageAdmins, canManageSettings } from "@/lib/permissions";
import { requireUser } from "@/lib/session";
import styles from "./page.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("settings");

  return { title: `${t("pages.members")} — Family Budget` };
}

// Заявки, учасники з ролями й код запрошення; для глави й керуючих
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

  return (
    <>
      <PageHeader
        title={t("pages.members")}
        back={{ href: "/menu", label: tc("backMenu") }}
      />

      {/* Нові заявки першими: їх треба розглянути */}
      {pending.length > 0 && (
        <Card title={t("requests")}>
          <ul>
            {pending.map((member) => (
              <ItemRow key={member.id} title={member.displayName}>
                <IdForm
                  action={approveMemberAction}
                  id={member.id}
                  label={t("approve")}
                  variant="primary"
                />
                <IdForm
                  action={rejectMemberAction}
                  id={member.id}
                  label={t("reject")}
                  variant="danger"
                  confirm={{
                    title: t("rejectTitle"),
                    text: member.displayName,
                    confirm: t("reject"),
                    cancel: tc("cancel"),
                  }}
                />
              </ItemRow>
            ))}
          </ul>
        </Card>
      )}

      <Card title={t("members")}>
        <ul>
          {active.map((member) => (
            <ItemRow
              key={member.id}
              title={member.displayName}
              meta={t(`roles.${member.role}`)}
            >
              {isOwner && member.role !== "owner" && (
                <IdForm
                  action={setMemberRoleAction}
                  id={member.id}
                  hidden={{
                    role: member.role === "admin" ? "member" : "admin",
                  }}
                  label={
                    member.role === "admin" ? t("revokeAdmin") : t("makeAdmin")
                  }
                />
              )}
            </ItemRow>
          ))}
        </ul>
      </Card>

      {data.inviteCode && (
        <Card title={t("inviteTitle")} description={t("inviteText")}>
          <p className={styles.code}>{formatInviteCode(data.inviteCode)}</p>

          {isOwner && (
            <form action={regenerateInviteCodeAction}>
              <Button type="submit" variant="secondary" size="sm">
                {t("regenerateCode")}
              </Button>
            </form>
          )}
        </Card>
      )}
    </>
  );
}
