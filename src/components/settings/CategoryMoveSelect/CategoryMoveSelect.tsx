"use client";

import { useRef } from "react";
import { moveCategoryAction } from "@/actions/settings";
import styles from "./CategoryMoveSelect.module.css";

type CategoryMoveSelectProps = {
  categoryId: string;
  categoryName: string;
  subgroupId: string | null;
  subgroups: { id: string; name: string }[];
};

// Перенесення одразу при виборі, без окремої кнопки
export default function CategoryMoveSelect({
  categoryId,
  categoryName,
  subgroupId,
  subgroups,
}: CategoryMoveSelectProps) {
  const formRef = useRef<HTMLFormElement>(null);

  return (
    <form ref={formRef} action={moveCategoryAction} className={styles.form}>
      <input type="hidden" name="id" value={categoryId} />

      <select
        name="subgroupId"
        defaultValue={subgroupId ?? ""}
        aria-label={`Підрозділ для категорії «${categoryName}»`}
        className={styles.select}
        onChange={() => formRef.current?.requestSubmit()}
      >
        <option value="">Без підрозділу</option>
        {subgroups.map((subgroup) => (
          <option key={subgroup.id} value={subgroup.id}>
            {subgroup.name}
          </option>
        ))}
      </select>
    </form>
  );
}
