import Link from "next/link";
import Button from "@/components/ui/Button/Button";
import Field from "@/components/ui/Field/Field";
import type { FilterGroup } from "@/lib/data/statistics";
import type { StatisticsQuery } from "@/lib/validations/statistics";
import styles from "./StatisticsFilters.module.css";

type StatisticsFiltersProps = {
  query: StatisticsQuery;
  options: FilterGroup[];
};

export default function StatisticsFilters({
  query,
  options,
}: StatisticsFiltersProps) {
  return (
    <form method="get" className={styles.form}>
      <div className={styles.dates}>
        <Field label="Від" name="from" type="date" defaultValue={query.from} />
        <Field label="До" name="to" type="date" defaultValue={query.to} />
      </div>

      {options.length > 0 && (
        <div>
          <p className={styles.hint}>
            Оберіть розділ повністю або окремі категорії. Якщо нічого не обрано,
            враховуються всі.
          </p>

          <div className={styles.groups}>
            {options.map((group) => (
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
          </div>
        </div>
      )}

      <div className={styles.actions}>
        <Button type="submit">Показати</Button>

        <Link href="/statistics" className={styles.reset}>
          Скинути
        </Link>
      </div>
    </form>
  );
}
