import Link from "next/link";
import HiddenParams from "@/components/statistics/HiddenParams/HiddenParams";
import styles from "@/components/statistics/StatisticsFilters/StatisticsFilters.module.css";
import Button from "@/components/ui/Button/Button";
import Field from "@/components/ui/Field/Field";
import type { ItemOption } from "@/lib/data/statistics";
import type { ParamList } from "@/lib/statistics-params";
import type { IncomeQuery } from "@/lib/validations/statistics";

type IncomeFiltersProps = {
  query: IncomeQuery;
  options: ItemOption[];
  // Параметри витрат, щоб не втратити їх при відправці форми
  hiddenParams: ParamList;
  resetHref: string;
};

export default function IncomeFilters({
  query,
  options,
  hiddenParams,
  resetHref,
}: IncomeFiltersProps) {
  return (
    <form method="get" className={styles.form}>
      <HiddenParams params={hiddenParams} />

      <div className={styles.dates}>
        <Field label="Від" name="ifrom" type="date" defaultValue={query.from} />
        <Field label="До" name="ito" type="date" defaultValue={query.to} />
      </div>

      {options.length > 0 && (
        <div>
          <p className={styles.hint}>
            Оберіть окремі статті доходу. Якщо нічого не обрано, враховуються
            всі.
          </p>

          <div className={styles.groups}>
            {options.map((item) => (
              <label key={item.id} className={styles.check}>
                <input
                  type="checkbox"
                  name="income"
                  value={item.id}
                  defaultChecked={query.itemIds.includes(item.id)}
                />
                {item.title}
              </label>
            ))}
          </div>
        </div>
      )}

      <div className={styles.actions}>
        <Button type="submit">Показати</Button>

        <Link href={resetHref} className={styles.reset}>
          Скинути
        </Link>
      </div>
    </form>
  );
}
