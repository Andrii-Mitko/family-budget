import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import {
  ChevronRight,
  CircleHelp,
  Download,
  History,
  LayoutGrid,
  Repeat,
  Smartphone,
  Users,
} from "lucide-react";
import LogoutButton from "@/components/forms/LogoutButton/LogoutButton";
import InstallButton from "@/components/install/InstallButton/InstallButton";
import PageHeader from "@/components/layout/PageHeader/PageHeader";
import ActionList from "@/components/ui/ActionList/ActionList";
import ActionRow from "@/components/ui/ActionRow/ActionRow";
import Avatar from "@/components/ui/Avatar/Avatar";
import { getPendingCount } from "@/lib/data/members";
import { canManageAdmins, canManageSettings } from "@/lib/permissions";
import { requireUser } from "@/lib/session";
import { ANDROID_APP_URL } from "@/lib/site";
import styles from "./page.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("menu");

  return { title: `${t("title")} — Family Budget` };
}

// Меню як у застосунку: картка профілю, налаштування за роллю, експорт, інструкція
export default async function MenuPage() {
  const [t, ts, user] = await Promise.all([
    getTranslations("menu"),
    getTranslations("settings"),
    requireUser(),
  ]);
  const pendingCount = await getPendingCount(user);

  const isAdmin = canManageSettings(user.role);
  const isOwner = canManageAdmins(user.role);

  const exportHint = isOwner
    ? t("exportOwner")
    : isAdmin
      ? t("exportAdmin")
      : t("exportMember");

  return (
    <main className={styles.main}>
      <div className={`container ${styles.content}`}>
        <PageHeader title={t("title")} />

        <Link href="/profile" className={styles.profile}>
          <Avatar name={user.displayName} src={user.avatar} size={56} />
          <span className={styles.profileText}>
            <span className={styles.profileName}>{user.displayName}</span>
            <span className={styles.profileMeta}>
              {ts(`roles.${user.role}`)} · {user.email}
            </span>
          </span>
          <ChevronRight
            className={styles.chevron}
            size={20}
            aria-hidden="true"
          />
        </Link>

        <ActionList label={t("title")}>
          {isOwner && (
            <ActionRow
              href="/settings/budget"
              title={t("budget")}
              description={t("budgetHint")}
              icon={Repeat}
            />
          )}
          {isAdmin && (
            <ActionRow
              href="/settings/categories"
              title={t("categories")}
              description={t("categoriesHint")}
              icon={LayoutGrid}
            />
          )}
          {isOwner && (
            <ActionRow
              href="/settings/previous"
              title={t("previous")}
              description={t("previousHint")}
              icon={History}
            />
          )}
          {isAdmin && (
            <ActionRow
              href="/settings/members"
              title={t("members")}
              description={t("membersHint")}
              icon={Users}
              badge={pendingCount}
            />
          )}
          <ActionRow
            href="/api/export"
            kind="download"
            title={t("export")}
            description={exportHint}
            icon={Download}
          />
          <ActionRow
            href="/guide"
            title={t("guide")}
            description={t("guideHint")}
            icon={CircleHelp}
          />
          <ActionRow
            href={ANDROID_APP_URL}
            kind="external"
            title={t("android")}
            description={t("androidHint")}
            icon={Smartphone}
            tint="var(--color-positive)"
          />
        </ActionList>

        <InstallButton />

        <LogoutButton />
      </div>
    </main>
  );
}
