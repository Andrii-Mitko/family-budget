import type { Metadata } from "next";
import Link from "next/link";
import {
  addBudgetItemAction,
  addGroupAction,
  approveMemberAction,
  deleteBudgetItemAction,
  rejectMemberAction,
  savePeriodStartDayAction,
  setMemberRoleAction,
  updateDisplayNameAction,
  regenerateInviteCodeAction,
} from "@/actions/settings";
import ActionForm from "@/components/forms/ActionForm/ActionForm";
import IdForm from "@/components/forms/IdForm/IdForm";
import Header from "@/components/layout/Header/Header";
import ItemRow from "@/components/ui/ItemRow/ItemRow";
import Section from "@/components/ui/Section/Section";
import { getSettingsData, type SettingsItem } from "@/lib/data/settings";
import { formatCurrency, formatDate, getTodayIso } from "@/lib/format";
import {
  canManageAdmins,
  canManageSettings,
  roleLabels,
} from "@/lib/permissions";
import { getPeriodRange } from "@/lib/period";
import { requireUser } from "@/lib/session";
import styles from "./page.module.css";
import Button from "@/components/ui/Button/Button";
import { formatInviteCode } from "@/lib/invite-code";
import CategoryList from "@/components/settings/CategoryList/CategoryList";
import AddInline from "@/components/settings/AddInline/AddInline";
import IconPicker from "@/components/forms/IconPicker/IconPicker";
import BudgetItemRow from "@/components/settings/BudgetItemRow/BudgetItemRow";

export const metadata: Metadata = { title: "Налаштування — Family Budget" };

const sum = (items: SettingsItem[]): number =>
  items.reduce((total, item) => total + item.amount, 0);

export default async function SettingsPage() {
  const user = await requireUser();
  const data = await getSettingsData(user);

  const isAdmin = canManageSettings(user.role);
  const isOwner = canManageAdmins(user.role);

  const pending = data.members.filter((member) => member.status === "pending");
  const active = data.members.filter((member) => member.status === "active");
  const range = getPeriodRange(getTodayIso(), data.periodStartDay);

  const renderItems = (items: SettingsItem[]) =>
    items.length === 0 ? (
      <p className={styles.empty}>Поки порожньо</p>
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
                label="Видалити"
                variant="danger"
                icon="trash"
                size="sm"
              />
            }
          />
        ))}
      </ul>
    );

  const itemFields = [
    { name: "title", label: "Назва", maxLength: 100 },
    {
      name: "amount",
      label: "Сума, ₴",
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
          ← На головну
        </Link>

        <h1 className={styles.title}>Налаштування</h1>

        <div className={styles.grid}>
          {isAdmin && pending.length > 0 && (
            <Section title="Заявки на приєднання" wide>
              <ul>
                {pending.map((member) => (
                  <ItemRow key={member.id} title={member.displayName}>
                    <IdForm
                      action={approveMemberAction}
                      id={member.id}
                      label="Прийняти"
                      variant="primary"
                    />
                    <IdForm
                      action={rejectMemberAction}
                      id={member.id}
                      label="Відхилити"
                      variant="danger"
                    />
                  </ItemRow>
                ))}
              </ul>
            </Section>
          )}
          {isAdmin && data.inviteCode && (
            <Section
              title="Запрошення в сім’ю"
              description="Передайте код людині, яка має приєднатись. Вхід у сім’ю лише за кодом, а заявку потрібно підтвердити."
            >
              <p className={styles.code}>{formatInviteCode(data.inviteCode)}</p>

              {isOwner && (
                <form action={regenerateInviteCodeAction}>
                  <Button type="submit" variant="secondary" size="sm">
                    Згенерувати новий код
                  </Button>
                </form>
              )}
            </Section>
          )}
          <Section title="Профіль">
            <ActionForm
              action={updateDisplayNameAction}
              fields={[
                {
                  name: "displayName",
                  label: "Ваше ім’я",
                  defaultValue: user.displayName,
                  autoComplete: "name",
                  maxLength: 50,
                },
              ]}
              submitLabel="Зберегти ім’я"
              variant="primary"
            />
          </Section>

          {isOwner && (
            <Section
              title="Період"
              description={`Зараз: ${formatDate(range.startDate)} – ${formatDate(range.endDate)}. Вкажіть число, з якого починається період: 24 означає з 24-го по 23-є.`}
            >
              <ActionForm
                action={savePeriodStartDayAction}
                fields={[
                  {
                    name: "periodStartDay",
                    label: "День початку періоду (1–28)",
                    type: "number",
                    inputMode: "numeric",
                    min: 1,
                    max: 28,
                    defaultValue: data.periodStartDay,
                  },
                ]}
                submitLabel="Зберегти період"
                variant="primary"
              />
            </Section>
          )}

          {isOwner && (
            <Section
              title="Доходи"
              description={`Разом: ${formatCurrency(sum(data.income))}. Наприклад: зарплата, аванс.`}
            >
              {renderItems(data.income)}

              <ActionForm
                action={addBudgetItemAction}
                hidden={{ type: "income" }}
                fields={itemFields}
                submitLabel="Додати дохід"
              />
            </Section>
          )}

          {isOwner && (
            <Section
              title="Постійні витрати"
              description={`Разом: ${formatCurrency(sum(data.fixed))}. Наприклад: квартплата, кредит.`}
            >
              {renderItems(data.fixed)}

              <ActionForm
                action={addBudgetItemAction}
                hidden={{ type: "fixed" }}
                fields={itemFields}
                submitLabel="Додати витрату"
              />
            </Section>
          )}

          {isAdmin && (
            <Section
              title="Розділи й категорії"
              description="Натисніть на розділ, щоб розгорнути або згорнути його. Категорію з витратами можна лише приховати (значок ока), решту можна видалити."
              wide
            >
              {data.groups.length > 0 ? (
                <CategoryList groups={data.groups} />
              ) : (
                <p className={styles.empty}>Розділів ще немає</p>
              )}

              <AddInline
                action={addGroupAction}
                variant="primary"
                buttonLabel="Новий розділ"
                fieldLabel="Назва нового розділу"
                placeholder="Назва розділу"
                submitLabel="Додати розділ"
              >
                <IconPicker />
              </AddInline>
            </Section>
          )}

          {isAdmin && (
            <Section title="Учасники" wide>
              <ul>
                {active.map((member) => (
                  <ItemRow
                    key={member.id}
                    title={member.displayName}
                    meta={roleLabels[member.role]}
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
                            ? "Забрати права керуючого"
                            : "Зробити керуючим"
                        }
                      />
                    )}
                  </ItemRow>
                ))}
              </ul>
            </Section>
          )}
        </div>
      </div>
    </main>
  );
}
