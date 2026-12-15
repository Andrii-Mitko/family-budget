import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { updatePreviousItemAction } from "@/actions/settings";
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

  return { title: `${t("pages.previous")} — Family Budget` };
}

// Постійні статті минулого місяця: змінює лише глава, залишок перераховується сам
export default async function PreviousMonthPage() {
  const [t, tc, user, locale] = await Promise.all([
    getTranslations("settings"),
    getTranslations("common"),
    requireUser(),
    getIntlLocale(),
  ]);

  if (!canManageAdmins(user.role)) {
    redirect("/menu");
  }

  const { previous } = await getSettingsData(user);

  const previousMonth = previous
    ? new Intl.DateTimeFormat(locale, {
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      }).format(new Date(`${previous.startDate}T12:00:00Z`))
    : null;

  // Лише назва й сума, без видалення: змінюється знімок минулого місяця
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
            actions={null}
            action={updatePreviousItemAction}
          />
        ))}
      </ul>
    );

  return (
    <>
      <PageHeader
        title={t("pages.previous")}
        back={{ href: "/menu", label: tc("backMenu") }}
      />

      {previous && previousMonth ? (
        <Card
          title={t("previousTitle", { month: previousMonth })}
          description={t("previousText")}
        >
          <h3 className={styles.subTitle}>{t("income")}</h3>
          {renderItems(previous.income)}

          <h3 className={styles.subTitle}>{t("fixed")}</h3>
          {renderItems(previous.fixed)}
        </Card>
      ) : (
        <p className={styles.empty}>{t("previousEmpty")}</p>
      )}
    </>
  );
}
