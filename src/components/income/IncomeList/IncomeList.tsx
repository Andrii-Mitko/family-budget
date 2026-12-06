import { getTranslations } from "next-intl/server";
import { deleteIncomeEntryAction } from "@/actions/income";
import IdForm from "@/components/forms/IdForm/IdForm";
import ItemRow from "@/components/ui/ItemRow/ItemRow";
import type { IncomeEntryRow } from "@/lib/data/income";
import { formatCurrency } from "@/lib/format";

type IncomeListProps = {
  entries: IncomeEntryRow[];
  locale: string;
};

export default async function IncomeList({ entries, locale }: IncomeListProps) {
  const [t, tc] = await Promise.all([
    getTranslations("income"),
    getTranslations("common"),
  ]);

  return (
    <ul>
      {entries.map((entry) => {
        const amount = formatCurrency(entry.amount, locale);
        // Системний перенос показуємо мовою інтерфейсу, а не як збережено в базі
        const title = entry.carryover
          ? t(`carryover.${entry.carryover}`)
          : entry.title;
        const author = entry.carryover
          ? t("carryover.author")
          : entry.authorName;

        return (
          <ItemRow key={entry.id} title={title} meta={`${amount} · ${author}`}>
            {entry.canDelete && (
              <IdForm
                action={deleteIncomeEntryAction}
                id={entry.id}
                label={tc("delete")}
                variant="danger"
                icon="trash"
                size="sm"
                confirm={{
                  title: t("deleteTitle"),
                  text: `${title} · ${amount}`,
                  confirm: tc("delete"),
                  cancel: tc("cancel"),
                }}
              />
            )}
          </ItemRow>
        );
      })}
    </ul>
  );
}
