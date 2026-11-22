import {
  addCategoryAction,
  removeCategoryAction,
  removeGroupAction,
  restoreCategoryAction,
  restoreGroupAction,
} from "@/actions/settings";
import IdForm from "@/components/forms/IdForm/IdForm";
import AddInline from "@/components/settings/AddInline/AddInline";
import CategoryRow from "@/components/settings/CategoryRow/CategoryRow";
import GroupCard from "@/components/settings/GroupCard/GroupCard";
import type { SettingsGroup } from "@/lib/data/settings";
import styles from "./CategoryList.module.css";

type CategoryListProps = {
  groups: SettingsGroup[];
};

export default function CategoryList({ groups }: CategoryListProps) {
  return (
    <div className={styles.list}>
      {groups.map((group) => (
        <GroupCard
          key={group.id}
          id={group.id}
          name={group.name}
          icon={group.icon}
          isHidden={group.isHidden}
          count={group.categories.length}
          actions={
            group.isHidden ? (
              <IdForm
                action={restoreGroupAction}
                id={group.id}
                label="Показати розділ"
                icon="restore"
                size="sm"
              />
            ) : (
              <IdForm
                action={removeGroupAction}
                id={group.id}
                label={
                  group.isUsed
                    ? "Приховати розділ (є витрати)"
                    : "Видалити розділ"
                }
                variant="danger"
                icon={group.isUsed ? "hide" : "trash"}
                size="sm"
              />
            )
          }
        >
          {group.categories.length > 0 && (
            <ul className={styles.tree}>
              {group.categories.map((category) => (
                <CategoryRow
                  key={category.id}
                  id={category.id}
                  name={category.name}
                  isHidden={category.isHidden}
                  actions={
                    category.isHidden ? (
                      <IdForm
                        action={restoreCategoryAction}
                        id={category.id}
                        label="Показати категорію"
                        icon="restore"
                        size="sm"
                      />
                    ) : (
                      <IdForm
                        action={removeCategoryAction}
                        id={category.id}
                        label={
                          category.isUsed
                            ? "Приховати категорію (є витрати)"
                            : "Видалити категорію"
                        }
                        variant="danger"
                        icon={category.isUsed ? "hide" : "trash"}
                        size="sm"
                      />
                    )
                  }
                />
              ))}
            </ul>
          )}

          {!group.isHidden && (
            <div className={styles.add}>
              <AddInline
                action={addCategoryAction}
                hidden={{ groupId: group.id }}
                buttonLabel={`Додати категорію в «${group.name}»`}
                fieldLabel={`Нова категорія в розділі ${group.name}`}
                placeholder="Назва категорії"
                submitLabel="Додати категорію"
              />
            </div>
          )}
        </GroupCard>
      ))}
    </div>
  );
}
