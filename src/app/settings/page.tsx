import type { Metadata } from "next";
import Link from "next/link";
import {
  approveMemberAction,
  deleteBudgetItemAction,
  rejectMemberAction,
  removeCategoryAction,
  restoreCategoryAction,
  setMemberRoleAction,
} from "@/actions/settings";
import BudgetItemForm from "@/components/forms/BudgetItemForm/BudgetItemForm";
import CategoryForm from "@/components/forms/CategoryForm/CategoryForm";
import PeriodForm from "@/components/forms/PeriodForm/PeriodForm";
import Header from "@/components/layout/Header/Header";
import Button from "@/components/ui/Button/Button";
import ItemRow from "@/components/ui/ItemRow/ItemRow";
import Section from "@/components/ui/Section/Section";
import { getSettingsData, type SettingsItem } from "@/lib/data/settings";
import { formatCurrency } from "@/lib/format";
import { canManageAdmins, roleLabels } from "@/lib/permissions";
import { requireAdmin } from "@/lib/session";
import styles from "./page.module.css";

export const metadata: Metadata = { title: "Налаштування — Family Budget" };

const sum = (items: SettingsItem[]): number =>
  items.reduce((total, item) => total + item.amount, 0);

export default async function SettingsPage() {
  const user = await requireAdmin();
  const data = await getSettingsData(user.familyId);
  const isOwner = canManageAdmins(user.role);

  const pending = data.members.filter((member) => member.status === "pending");
  const active = data.members.filter((member) => member.status === "active");

  const renderItems = (items: SettingsItem[]) =>
    items.length === 0 ? (
      <p className={styles.empty}>Поки порожньо</p>
    ) : (
      <ul>
        {items.map((item) => (
          <ItemRow
            key={item.id}
            title={item.title}
            meta={formatCurrency(item.amount)}
          >
            <form action={deleteBudgetItemAction}>
              <input type="hidden" name="id" value={item.id} />
              <Button type="submit" variant="danger" size="sm">
                Видалити
              </Button>
            </form>
          </ItemRow>
        ))}
      </ul>
    );

  return (
    <main className={styles.main}>
      <div className="container">
        <Header displayName={user.displayName} />

        <Link href="/" className={styles.back}>
          ← На головну
        </Link>

        <h1 className={styles.title}>Налаштування</h1>

        <div className={styles.grid}>
          <Section
            title="Період"
            description="Від зарплати до зарплати. Дні рахуються включно."
            wide
          >
            <PeriodForm
              startDate={data.period?.startDate}
              endDate={data.period?.endDate}
            />
          </Section>

          <Section
            title="Доходи"
            description={`Разом: ${formatCurrency(sum(data.income))}`}
          >
            {renderItems(data.income)}
            <BudgetItemForm type="income" />
          </Section>

          <Section
            title="Постійні витрати"
            description={`Разом: ${formatCurrency(sum(data.fixed))}`}
          >
            {renderItems(data.fixed)}
            <BudgetItemForm type="fixed" />
          </Section>

          <Section
            title="Категорії витрат"
            description="Використану категорію можна лише приховати."
            wide
          >
            {data.categories.length > 0 && (
              <ul>
                {data.categories.map((category) => (
                  <ItemRow
                    key={category.id}
                    title={category.name}
                    meta={category.isHidden ? "Прихована" : undefined}
                    muted={category.isHidden}
                  >
                    {category.isHidden ? (
                      <form action={restoreCategoryAction}>
                        <input type="hidden" name="id" value={category.id} />
                        <Button type="submit" variant="secondary" size="sm">
                          Повернути
                        </Button>
                      </form>
                    ) : (
                      <form action={removeCategoryAction}>
                        <input type="hidden" name="id" value={category.id} />
                        <Button type="submit" variant="danger" size="sm">
                          Видалити
                        </Button>
                      </form>
                    )}
                  </ItemRow>
                ))}
              </ul>
            )}

            <CategoryForm />
          </Section>

          {pending.length > 0 && (
            <Section title="Заявки на приєднання" wide>
              <ul>
                {pending.map((member) => (
                  <ItemRow key={member.id} title={member.displayName}>
                    <form action={approveMemberAction}>
                      <input type="hidden" name="id" value={member.id} />
                      <Button type="submit" size="sm">
                        Прийняти
                      </Button>
                    </form>

                    <form action={rejectMemberAction}>
                      <input type="hidden" name="id" value={member.id} />
                      <Button type="submit" variant="danger" size="sm">
                        Відхилити
                      </Button>
                    </form>
                  </ItemRow>
                ))}
              </ul>
            </Section>
          )}

          <Section title="Учасники" wide>
            <ul>
              {active.map((member) => (
                <ItemRow
                  key={member.id}
                  title={member.displayName}
                  meta={roleLabels[member.role]}
                >
                  {isOwner && member.role !== "owner" && (
                    <form action={setMemberRoleAction}>
                      <input type="hidden" name="id" value={member.id} />
                      <input
                        type="hidden"
                        name="role"
                        value={member.role === "admin" ? "member" : "admin"}
                      />
                      <Button type="submit" variant="secondary" size="sm">
                        {member.role === "admin"
                          ? "Забрати права адміна"
                          : "Зробити адміном"}
                      </Button>
                    </form>
                  )}
                </ItemRow>
              ))}
            </ul>
          </Section>
        </div>
      </div>
    </main>
  );
}
