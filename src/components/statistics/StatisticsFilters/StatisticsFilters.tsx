import Link from "next/link";
import HiddenParams from "@/components/statistics/HiddenParams/HiddenParams";
import Button from "@/components/ui/Button/Button";
import Field from "@/components/ui/Field/Field";
import type { FilterGroup, ItemOption } from "@/lib/data/statistics";
import type { ParamList } from "@/lib/statistics-params";
import type { StatisticsQuery } from "@/lib/validations/statistics";
import styles from "./StatisticsFilters.module.css";

type StatisticsFiltersProps = {
  query: StatisticsQuery;
  groups: FilterGroup[];
  fixedOptions: ItemOption[];
  // Параметри доходів, щоб не втратити їх при відправці форми
  hiddenParams: ParamList;
  resetHref: string;
};

export default function StatisticsFilters({
  query,
  groups,
  fixedOptions,
  hiddenParams,
  resetHref,
}: StatisticsFiltersProps) {
  return (
    <form method="get" className={styles.form}>
      <HiddenParams params={hiddenParams} />

      <div className={styles.dates}>
        <Field label="Від" name="from" type="date" defaultValue={query.from} />
        <Field label="До" name="to" type="date" defaultValue={query.to} />
      </div>

      {(groups.length > 0 || fixedOptions.length > 0) && (
        <div>
          <p className={styles.hint}>
            Оберіть розділ повністю або окремі категорії. Якщо нічого не обрано,
            враховуються всі.
          </p>

          <div className={styles.groups}>
            {groups.map((group) => (
              <div key={group.id} className={styles.group}>
                <label className={`${styles.check} ${styles.groupCheck}`}>
                  <input
                    type="checkbox"
                    name="group"
                    value={group.id}
                    defaultChecked={query.groupIds.includes(group.id)}
                  />
                  {group.name}
                  {group.isHidden ? " (прихований)" : ""}
                </label>

                {group.categories.map((category) => (
                  <label key={category.id} className={styles.check}>
                    <input
                      type="checkbox"
                      name="category"
                      value={category.id}
                      defaultChecked={query.categoryIds.includes(category.id)}
                    />
                    {category.name}
                    {category.isHidden ? " (прихована)" : ""}
                  </label>
                ))}
              </div>
            ))}

            {fixedOptions.length > 0 && (
              <div className={styles.group}>
                <label className={`${styles.check} ${styles.groupCheck}`}>
                  <input
                    type="checkbox"
                    name="fixedAll"
                    value="1"
                    defaultChecked={query.includeFixed}
                  />
                  Постійні витрати
                </label>

                {fixedOptions.map((item) => (
                  <label key={item.id} className={styles.check}>
                    <input
                      type="checkbox"
                      name="fixed"
                      value={item.id}
                      defaultChecked={query.fixedIds.includes(item.id)}
                    />
                    {item.title}
                  </label>
                ))}
              </div>
            )}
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
