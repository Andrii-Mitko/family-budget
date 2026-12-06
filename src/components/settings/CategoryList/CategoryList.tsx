import {
  addCategoryAction,
  addSubgroupAction,
  hideSubgroupAction,
  removeCategoryAction,
  removeGroupAction,
  removeSubgroupAction,
  restoreCategoryAction,
  restoreGroupAction,
  restoreSubgroupAction,
} from "@/actions/settings";
import IdForm from "@/components/forms/IdForm/IdForm";
import AddInline from "@/components/settings/AddInline/AddInline";
import CategoryMoveSelect from "@/components/settings/CategoryMoveSelect/CategoryMoveSelect";
import CategoryRow from "@/components/settings/CategoryRow/CategoryRow";
import GroupCard from "@/components/settings/GroupCard/GroupCard";
import SubgroupCard from "@/components/settings/SubgroupCard/SubgroupCard";
import type { SettingsCategory, SettingsGroup } from "@/lib/data/settings";
import styles from "./CategoryList.module.css";

type CategoryListProps = {
  groups: SettingsGroup[];
};

// Усі категорії розділу, включно з тими, що в підрозділах
const countCategories = (group: SettingsGroup): number =>
  group.categories.length +
  group.subgroups.reduce(
    (sum, subgroup) => sum + subgroup.categories.length,
    0,
  );

function renderCategory(
  category: SettingsCategory,
  subgroupId: string | null,
  moveOptions: { id: string; name: string }[],
) {
  return (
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
          <>
            {moveOptions.length > 0 && (
              <CategoryMoveSelect
                categoryId={category.id}
                categoryName={category.name}
                subgroupId={subgroupId}
                subgroups={moveOptions}
              />
            )}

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
              // Приховування оборотне, тому підтвердження лише для видалення
              confirm={
                category.isUsed
                  ? undefined
                  : {
                      title: `Видалити категорію «${category.name}»?`,
                      text: "Цю дію не можна скасувати.",
                      confirm: "Видалити",
                      cancel: "Скасувати",
                    }
              }
            />
          </>
        )
      }
    />
  );
}

export default function CategoryList({ groups }: CategoryListProps) {
  return (
    <div className={styles.list}>
      {groups.map((group) => {
        // Переносити можна лише у видимі підрозділи
        const moveOptions = group.subgroups
          .filter((subgroup) => !subgroup.isHidden)
          .map(({ id, name }) => ({ id, name }));

        return (
          <GroupCard
            key={group.id}
            id={group.id}
            name={group.name}
            icon={group.icon}
            isHidden={group.isHidden}
            count={countCategories(group)}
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
                  confirm={{
                    title: group.isUsed
                      ? `Приховати розділ «${group.name}»?`
                      : `Видалити розділ «${group.name}»?`,
                    // Невикористані категорії видаляються в обох випадках
                    text: group.isUsed
                      ? "Розділ буде приховано, витрати збережуться. Категорії без витрат буде видалено назавжди."
                      : "Розділ, його підрозділи й усі категорії буде видалено назавжди.",
                    confirm: group.isUsed ? "Приховати" : "Видалити",
                    cancel: "Скасувати",
                  }}
                />
              )
            }
          >
            {group.categories.length > 0 && (
              <ul className={styles.tree}>
                {group.categories.map((category) =>
                  renderCategory(category, null, moveOptions),
                )}
              </ul>
            )}

            {group.subgroups.length > 0 && (
              <ul className={styles.subgroups}>
                {group.subgroups.map((subgroup) => (
                  <SubgroupCard
                    key={subgroup.id}
                    id={subgroup.id}
                    name={subgroup.name}
                    isHidden={subgroup.isHidden}
                    count={subgroup.categories.length}
                    actions={
                      subgroup.isHidden ? (
                        <IdForm
                          action={restoreSubgroupAction}
                          id={subgroup.id}
                          label="Показати підрозділ"
                          icon="restore"
                          size="sm"
                        />
                      ) : (
                        <>
                          <IdForm
                            action={hideSubgroupAction}
                            id={subgroup.id}
                            label="Приховати підрозділ"
                            icon="hide"
                            size="sm"
                          />

                          <IdForm
                            action={removeSubgroupAction}
                            id={subgroup.id}
                            label="Видалити підрозділ"
                            variant="danger"
                            icon="trash"
                            size="sm"
                            confirm={{
                              title: `Видалити підрозділ «${subgroup.name}»?`,
                              text: "Категорії підрозділу перейдуть у розділ, витрати збережуться.",
                              confirm: "Видалити",
                              cancel: "Скасувати",
                            }}
                          />
                        </>
                      )
                    }
                  >
                    {subgroup.categories.length > 0 && (
                      <ul className={styles.tree}>
                        {subgroup.categories.map((category) =>
                          renderCategory(category, subgroup.id, moveOptions),
                        )}
                      </ul>
                    )}

                    {!group.isHidden && !subgroup.isHidden && (
                      <div className={styles.add}>
                        <AddInline
                          action={addCategoryAction}
                          hidden={{
                            groupId: group.id,
                            subgroupId: subgroup.id,
                          }}
                          buttonLabel={`Додати категорію в «${subgroup.name}»`}
                          fieldLabel={`Нова категорія в підрозділі ${subgroup.name}`}
                          placeholder="Назва категорії"
                          submitLabel="Додати категорію"
                        />
                      </div>
                    )}
                  </SubgroupCard>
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

                <AddInline
                  action={addSubgroupAction}
                  hidden={{ groupId: group.id }}
                  buttonLabel={`Додати підрозділ у «${group.name}»`}
                  fieldLabel={`Новий підрозділ у розділі ${group.name}`}
                  placeholder="Назва підрозділу"
                  submitLabel="Додати підрозділ"
                />
              </div>
            )}
          </GroupCard>
        );
      })}
    </div>
  );
}
