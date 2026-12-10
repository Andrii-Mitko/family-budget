import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import {
  addBudgetItemAction,
  addGroupAction,
  approveMemberAction,
  deleteBudgetItemAction,
  rejectMemberAction,
  setMemberRoleAction,
  regenerateInviteCodeAction,
  updatePreviousItemAction,
} from "@/actions/settings";
import ActionForm from "@/components/forms/ActionForm/ActionForm";
import IdForm from "@/components/forms/IdForm/IdForm";
import Header from "@/components/layout/Header/Header";
import ItemRow from "@/components/ui/ItemRow/ItemRow";
import Section from "@/components/ui/Section/Section";
import { getSettingsData, type SettingsItem } from "@/lib/data/settings";
import { formatCurrency } from "@/lib/format";
import { canManageAdmins, canManageSettings } from "@/lib/permissions";
import { requireUser } from "@/lib/session";
import Button from "@/components/ui/Button/Button";
import { formatInviteCode } from "@/lib/invite-code";
import CategoryList from "@/components/settings/CategoryList/CategoryList";
import AddInline from "@/components/settings/AddInline/AddInline";
import IconPicker from "@/components/forms/IconPicker/IconPicker";
import BudgetItemRow from "@/components/settings/BudgetItemRow/BudgetItemRow";
import AndroidAppLink from "@/components/install/AndroidAppLink/AndroidAppLink";
import InstallButton from "@/components/install/InstallButton/InstallButton";
import { getIntlLocale } from "@/i18n/server";
import styles from "./page.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("settings");

  return { title: `${t("title")} — Family Budget` };
}

const sum = (items: SettingsItem[]): number =>
  items.reduce((total, item) => total + item.amount, 0);

export default async function SettingsPage() {
  const [t, tc, user, locale] = await Promise.all([
    getTranslations("settings"),
    getTranslations("common"),
    requireUser(),
    getIntlLocale(),
  ]);
  const data = await getSettingsData(user);

  const isAdmin = canManageSettings(user.role);
  const isOwner = canManageAdmins(user.role);

  const pending = data.members.filter((member) => member.status === "pending");
  const active = data.members.filter((member) => member.status === "active");

  const renderItems = (items: SettingsItem[]) =>
    items.length === 0 ? (
      <p className={styles.empty}>{t("empty")}</p>
    ) : (
      <ul>
        {items.map((item) => (
          <BudgetItemRow
            key={item.id}
            id={item.id}
            title={item.title}
            amount={item.amount}
            amountLabel={formatCurrency(item.amount)}
            actions={
              <IdForm
                action={deleteBudgetItemAction}
                id={item.id}
                label={tc("delete")}
                variant="danger"
                icon="trash"
                size="sm"
                confirm={{
                  title: t("deleteItemTitle"),
                  text: `${item.title} · ${formatCurrency(item.amount)}`,
                  confirm: tc("delete"),
                  cancel: tc("cancel"),
                }}
              />
            }
          />
        ))}
      </ul>
    );

  // Статті минулого місяця: лише назва й сума, без видалення
  const renderPreviousItems = (items: SettingsItem[]) =>
    items.length === 0 ? (
      <p className={styles.empty}>{t("empty")}</p>
    ) : (
      <ul>
        {items.map((item) => (
          <BudgetItemRow
            key={item.id}
            id={item.id}
            title={item.title}
            amount={item.amount}
            amountLabel={formatCurrency(item.amount, locale)}
            actions={null}
            action={updatePreviousItemAction}
          />
        ))}
      </ul>
    );

  const previousMonth = data.previous
    ? new Intl.DateTimeFormat(locale, {
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      }).format(new Date(`${data.previous.startDate}T12:00:00Z`))
    : null;

  const itemFields = [
    { name: "title", label: t("itemTitle"), maxLength: 100 },
    {
      name: "amount",
      label: t("itemAmount"),
      type: "number" as const,
      inputMode: "decimal" as const,
      step: "0.01",
      min: "0.01",
    },
  ];

  return (
    <main className={styles.main}>
      <div className="container">
        <Header displayName={user.displayName} />

        <Link href="/" className={styles.back}>
          {tc("back")}
        </Link>

        <h1 className={styles.title}>{t("title")}</h1>

        <div className={styles.grid}>
          {isOwner && (
            <Section
              title={t("income")}
              description={t("incomeDescription", {
                total: formatCurrency(sum(data.income)),
              })}
            >
              {renderItems(data.income)}

              <ActionForm
                action={addBudgetItemAction}
                hidden={{ type: "income" }}
                fields={itemFields}
                submitLabel={t("addIncome")}
              />
            </Section>
          )}

          {isOwner && data.previous && previousMonth && (
            <Section
              title={t("previousTitle", { month: previousMonth })}
              description={t("previousText")}
            >
              <h3 className={styles.subTitle}>{t("income")}</h3>
              {renderPreviousItems(data.previous.income)}

              <h3 className={styles.subTitle}>{t("fixed")}</h3>
              {renderPreviousItems(data.previous.fixed)}
            </Section>
          )}

          {isOwner && (
            <Section
              title={t("fixed")}
              description={t("fixedDescription", {
                total: formatCurrency(sum(data.fixed)),
              })}
            >
              {renderItems(data.fixed)}

              <ActionForm
                action={addBudgetItemAction}
                hidden={{ type: "fixed" }}
                fields={itemFields}
                submitLabel={t("addFixed")}
              />
            </Section>
          )}
          {isAdmin && (
            <Section
              title={t("groupsTitle")}
              description={t("groupsText")}
              wide
            >
              {data.groups.length > 0 ? (
                <CategoryList groups={data.groups} />
              ) : (
                <p className={styles.empty}>{t("noGroups")}</p>
              )}

              <AddInline
                action={addGroupAction}
                variant="primary"
                buttonLabel={t("newGroup")}
                fieldLabel={t("newGroupLabel")}
                placeholder={t("newGroupPlaceholder")}
                submitLabel={t("addGroup")}
              >
                <IconPicker />
              </AddInline>
            </Section>
          )}
          {isAdmin && (
            <Section title={t("members")} wide>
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
                          member.role === "admin"
                            ? t("revokeAdmin")
                            : t("makeAdmin")
                        }
                      />
                    )}
                  </ItemRow>
                ))}
              </ul>
            </Section>
          )}
          {isAdmin && pending.length > 0 && (
            <Section title={t("requests")} wide>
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
            </Section>
          )}
          {isAdmin && data.inviteCode && (
            <Section title={t("inviteTitle")} description={t("inviteText")}>
              <p className={styles.code}>{formatInviteCode(data.inviteCode)}</p>

              {isOwner && (
                <form action={regenerateInviteCodeAction}>
                  <Button type="submit" variant="secondary" size="sm">
                    {t("regenerateCode")}
                  </Button>
                </form>
              )}
            </Section>
          )}
          <Section title={t("guideTitle")} description={t("guideText")}>
            <Link href="/guide" className={styles.guideLink}>
              {t("guideLink")}
            </Link>
          </Section>
          <Section title={t("installTitle")} description={t("installText")}>
            <AndroidAppLink
              label={t("installAndroid")}
              hint={t("installAndroidHint")}
            />
            <InstallButton />
          </Section>
        </div>
      </div>
    </main>
  );
}
