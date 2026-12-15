import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import {
  addBudgetItemAction,
  deleteBudgetItemAction,
} from "@/actions/settings";
import ActionForm from "@/components/forms/ActionForm/ActionForm";
import IdForm from "@/components/forms/IdForm/IdForm";
import PageHeader from "@/components/layout/PageHeader/PageHeader";
import BudgetItemRow from "@/components/settings/BudgetItemRow/BudgetItemRow";
import Card from "@/components/ui/Card/Card";
import { getIntlLocale } from "@/i18n/server";
import { getSettingsData, type SettingsItem } from "@/lib/data/settings";
import { formatCurrency } from "@/lib/format";
import { canManageAdmins } from "@/lib/permissions";
import { requireUser } from "@/lib/session";
import styles from "./page.module.css";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("settings");

  return { title: `${t("pages.budget")} — Family Budget` };
}

const sum = (items: SettingsItem[]): number =>
  items.reduce((total, item) => total + item.amount, 0);

// Постійні доходи й витрати поточного місяця; веде лише глава сім'ї
export default async function BudgetPage() {
  const [t, tc, user, locale] = await Promise.all([
    getTranslations("settings"),
    getTranslations("common"),
    requireUser(),
    getIntlLocale(),
  ]);

  if (!canManageAdmins(user.role)) {
    redirect("/menu");
  }

  const data = await getSettingsData(user);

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
            amountLabel={formatCurrency(item.amount, locale)}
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
                  text: `${item.title} · ${formatCurrency(item.amount, locale)}`,
                  confirm: tc("delete"),
                  cancel: tc("cancel"),
                }}
              />
            }
          />
        ))}
      </ul>
    );

  return (
    <>
      <PageHeader
        title={t("pages.budget")}
        back={{ href: "/menu", label: tc("backMenu") }}
      />

      <Card
        title={t("income")}
        description={t("incomeDescription", {
          total: formatCurrency(sum(data.income), locale),
        })}
      >
        {renderItems(data.income)}

        <ActionForm
          action={addBudgetItemAction}
          hidden={{ type: "income" }}
          fields={itemFields}
          submitLabel={t("addIncome")}
        />
      </Card>

      <Card
        title={t("fixed")}
        description={t("fixedDescription", {
          total: formatCurrency(sum(data.fixed), locale),
        })}
      >
        {renderItems(data.fixed)}

        <ActionForm
          action={addBudgetItemAction}
          hidden={{ type: "fixed" }}
          fields={itemFields}
          submitLabel={t("addFixed")}
        />
      </Card>
    </>
  );
}
