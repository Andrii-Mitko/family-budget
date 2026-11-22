import {
  addCategoryAction,
  removeCategoryAction,
  removeGroupAction,
  renameCategoryAction,
  renameGroupAction,
  restoreCategoryAction,
  restoreGroupAction,
} from "@/actions/settings";
import ActionForm from "@/components/forms/ActionForm/ActionForm";
import IdForm from "@/components/forms/IdForm/IdForm";
import type { SettingsGroup } from "@/lib/data/settings";
import styles from "./CategoryGroupCard.module.css";

type CategoryGroupCardProps = {
  group: SettingsGroup;
};

export default function CategoryGroupCard({ group }: CategoryGroupCardProps) {
  return (
    <article className={styles.card}>
      <div className={styles.row}>
        <ActionForm
          action={renameGroupAction}
          hidden={{ id: group.id }}
          fields={[
            {
              name: "name",
              label: "Назва розділу",
              defaultValue: group.name,
              maxLength: 50,
              hideLabel: true,
            },
          ]}
          submitLabel="Зберегти"
          inline
        />

        {group.isHidden ? (
          <IdForm
            action={restoreGroupAction}
            id={group.id}
            label="Повернути розділ"
          />
        ) : (
          <IdForm
            action={removeGroupAction}
            id={group.id}
            label="Видалити розділ"
            variant="danger"
          />
        )}
      </div>

      {group.isHidden && <p className={styles.note}>Розділ прихований</p>}

      <ul className={styles.list}>
        {group.categories.map((category) => (
          <li key={category.id} className={styles.row}>
            <ActionForm
              action={renameCategoryAction}
              hidden={{ id: category.id }}
              fields={[
                {
                  name: "name",
                  label: `Назва категорії ${category.name}`,
                  defaultValue: category.name,
                  maxLength: 50,
                  hideLabel: true,
                },
              ]}
              submitLabel="Зберегти"
              inline
            />

            {category.isHidden ? (
              <IdForm
                action={restoreCategoryAction}
                id={category.id}
                label="Повернути"
              />
            ) : (
              <IdForm
                action={removeCategoryAction}
                id={category.id}
                label="Видалити"
                variant="danger"
              />
            )}
          </li>
        ))}
      </ul>

      <ActionForm
        action={addCategoryAction}
        hidden={{ groupId: group.id }}
        fields={[{ name: "name", label: "Нова категорія", maxLength: 50 }]}
        submitLabel="Додати"
        inline
      />
    </article>
  );
}
