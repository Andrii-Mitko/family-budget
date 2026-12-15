import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import PageHeader from "@/components/layout/PageHeader/PageHeader";
import { requireUser } from "@/lib/session";
import styles from "./page.module.css";

const SECTION_IDS = [
  "start",
  "family",
  "budget",
  "categories",
  "expenses",
  "month",
  "statistics",
  "profile",
  "install",
] as const;

// Кроки лежать у перекладах масивом, тому безпечно звужуємо тип
const toList = (value: unknown): string[] =>
  Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("guide");

  return { title: `${t("title")} — Family Budget` };
}

export default async function GuidePage() {
  // requireUser — інструкція лише для тих, хто увійшов
  const [t, tc] = await Promise.all([
    getTranslations("guide"),
    getTranslations("common"),
    requireUser(),
  ]);

  return (
    <main className={styles.main}>
      <div className="container">
        <PageHeader
          title={t("title")}
          back={{ href: "/menu", label: tc("backMenu") }}
        />
        <p className={styles.lead}>{t("lead")}</p>

        <nav className={styles.toc} aria-label={t("tocLabel")}>
          <ol className={styles.tocList}>
            {SECTION_IDS.map((id) => (
              <li key={id}>
                <a href={`#${id}`} className={styles.tocLink}>
                  {t(`sections.${id}.title`)}
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <div className={styles.sections}>
          {SECTION_IDS.map((id, index) => (
            <section
              key={id}
              id={id}
              className={styles.card}
              aria-labelledby={`${id}-title`}
            >
              <h2 id={`${id}-title`} className={styles.cardTitle}>
                <span className={styles.number} aria-hidden="true">
                  {index + 1}
                </span>
                {t(`sections.${id}.title`)}
              </h2>

              <p className={styles.text}>{t(`sections.${id}.intro`)}</p>

              <ol className={styles.steps}>
                {toList(t.raw(`sections.${id}.steps`)).map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      </div>
    </main>
  );
}
