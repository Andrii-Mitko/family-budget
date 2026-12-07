import { getTranslations } from "next-intl/server";
import { deleteIncomeEntryAction } from "@/actions/income";
import IdForm from "@/components/forms/IdForm/IdForm";
import IncomeEditForm from "@/components/forms/IncomeEditForm/IncomeEditForm";
import ItemRow from "@/components/ui/ItemRow/ItemRow";
import type { IncomeEntryRow } from "@/lib/data/income";
import { formatCurrency } from "@/lib/format";

type IncomeListProps = {
  entries: IncomeEntryRow[];
  locale: string;
  // YYYY-MM-DD: верхня межа дати у вікні редагування
  today: string;
};

export default async function IncomeList({
  entries,
  locale,
  today,
}: IncomeListProps) {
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
          <ItemRow
            key={entry.id}
            title={title}
            meta={`${amount} · ${author}`}
            comment={entry.comment}
          >
            {entry.canEdit && <IncomeEditForm entry={entry} today={today} />}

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
