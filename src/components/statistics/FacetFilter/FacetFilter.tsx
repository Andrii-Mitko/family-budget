"use client";

import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";
import Button from "@/components/ui/Button/Button";
import styles from "./FacetFilter.module.css";

export type FacetItem = { id: string; label: string };

export type Facet = {
  id: string;
  title: string;
  // Параметр «весь розділ». Якщо не задано, кожен пункт відправляється окремо
  allName?: string;
  allValue?: string;
  itemName: string;
  items: FacetItem[];
  initialAll: boolean;
  initialIds: string[];
  // Відкрити розділ одразу, навіть без вибору
  defaultOpen?: boolean;
};

type Selection = { all: boolean; ids: string[] };

type FacetFilterProps = {
  facets: Facet[];
};

// Які розділи показано й що вибрано в адресі
const getFacetsKey = (facets: Facet[]) =>
  JSON.stringify(
    facets.map((facet) => [facet.id, facet.initialAll, facet.initialIds]),
  );

// Інша вкладка чи прибрана плашка — вибір починається заново з адреси.
// Без key React лишав би вибір від попередніх розділів
export default function FacetFilter({ facets }: FacetFilterProps) {
  return <FacetFields key={getFacetsKey(facets)} facets={facets} />;
}

function FacetFields({ facets }: FacetFilterProps) {
  const t = useTranslations("statistics.filters");
  const uid = useId();

  const [selection, setSelection] = useState<Record<string, Selection>>(() =>
    Object.fromEntries(
      facets.map((facet) => [
        facet.id,
        facet.initialAll && facet.allName
          ? { all: true, ids: [] }
          : { all: false, ids: facet.initialIds },
      ]),
    ),
  );

  // Розділи з вибором відкриті одразу
  const [expanded, setExpanded] = useState<string[]>(() =>
    facets
      .filter(
        (facet) =>
          facet.defaultOpen || facet.initialAll || facet.initialIds.length > 0,
      )
      .map((facet) => facet.id),
  );

  const update = (id: string, next: Selection) =>
    setSelection((prev) => ({ ...prev, [id]: next }));

  const toggleOpen = (id: string) =>
    setExpanded((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );

  const buildSelection = (getSelection: (facet: Facet) => Selection) =>
    Object.fromEntries(facets.map((facet) => [facet.id, getSelection(facet)]));

  // Для розділів з allName вибираємо розділ цілим, для решти всі пункти
  const selectAll = () =>
    setSelection(
      buildSelection((facet) =>
        facet.allName
          ? { all: true, ids: [] }
          : { all: false, ids: facet.items.map((item) => item.id) },
      ),
    );

  const clearAll = () =>
    setSelection(buildSelection(() => ({ all: false, ids: [] })));

  const toggleAll = (facet: Facet, checked: boolean) => {
    if (facet.allName) {
      update(facet.id, { all: checked, ids: [] });
      return;
    }

    update(facet.id, {
      all: false,
      ids: checked ? facet.items.map((item) => item.id) : [],
    });
  };

  const toggleItem = (facet: Facet, itemId: string, checked: boolean) => {
    const current = selection[facet.id];
    // Якщо був обраний весь розділ, розгортаємо його у список пунктів
    const base = current.all ? facet.items.map((item) => item.id) : current.ids;

    const ids = checked
      ? [...new Set([...base, itemId])]
      : base.filter((id) => id !== itemId);

    // Усі пункти обрано вручну: для розділів із allName це вибір розділу
    const isEverything =
      Boolean(facet.allName) && ids.length === facet.items.length;

    update(
      facet.id,
      isEverything ? { all: true, ids: [] } : { all: false, ids },
    );
  };

  return (
    <div className={styles.root}>
      <div className={styles.actions}>
        <Button type="button" variant="secondary" size="sm" onClick={selectAll}>
          {t("selectAll")}
        </Button>
        <Button type="button" variant="secondary" size="sm" onClick={clearAll}>
          {t("clearAll")}
        </Button>
      </div>

      <div className={styles.list}>
        {facets.map((facet) => {
          const current = selection[facet.id];
          const selectedCount = current.all
            ? facet.items.length
            : current.ids.length;
          const isAllChecked =
            current.all ||
            (facet.items.length > 0 && selectedCount === facet.items.length);
          const isPartial = !isAllChecked && selectedCount > 0;
          const isOpen = expanded.includes(facet.id);
          const panelId = `${uid}-${facet.id}`;

          return (
            <div key={facet.id} className={styles.facet}>
              {/* Значення форми беремо зі стану, тому згорнутий розділ теж відправляється */}
              {current.all && facet.allName ? (
                <input
                  type="hidden"
                  name={facet.allName}
                  value={facet.allValue}
                />
              ) : (
                current.ids.map((id) => (
                  <input
                    key={id}
                    type="hidden"
                    name={facet.itemName}
                    value={id}
                  />
                ))
              )}

              <div className={styles.header}>
                <label className={styles.allLabel}>
                  <input
                    type="checkbox"
                    className={styles.checkbox}
                    checked={isAllChecked}
                    ref={(element) => {
                      if (element) {
                        element.indeterminate = isPartial;
                      }
                    }}
                    onChange={(event) => toggleAll(facet, event.target.checked)}
                  />
                  <span className={styles.title}>{facet.title}</span>
                </label>

                {selectedCount > 0 && (
                  <span className={styles.count}>
                    {selectedCount}/{facet.items.length}
                  </span>
                )}

                <button
                  type="button"
                  className={styles.toggle}
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  aria-label={t(isOpen ? "collapse" : "expand", {
                    name: facet.title,
                  })}
                  onClick={() => toggleOpen(facet.id)}
                >
                  <ChevronDown
                    className={styles.chevron}
                    size={20}
                    aria-hidden="true"
                  />
                </button>
              </div>

              {isOpen && (
                <div id={panelId} className={styles.panel}>
                  {facet.items.map((item) => (
                    <label key={item.id} className={styles.item}>
                      <input
                        type="checkbox"
                        className={styles.checkbox}
                        checked={current.all || current.ids.includes(item.id)}
                        onChange={(event) =>
                          toggleItem(facet, item.id, event.target.checked)
                        }
                      />
                      {item.label}
                    </label>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
