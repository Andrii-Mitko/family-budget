import { getTranslations } from "next-intl/server";
import { z } from "zod";
import { getIntlLocale } from "@/i18n/server";
import { formatDate } from "@/lib/format";
import { LEGAL } from "@/lib/legal";
import styles from "./LegalDocument.module.css";

const sectionsSchema = z.array(
  z.object({
    title: z.string(),
    paragraphs: z.array(z.string()),
    items: z.array(z.string()).optional(),
    closing: z.array(z.string()).optional(),
  }),
);

type LegalDocumentProps = {
  kind: "privacy" | "terms";
};

export default async function LegalDocument({ kind }: LegalDocumentProps) {
  const [t, locale] = await Promise.all([
    getTranslations("legal"),
    getIntlLocale(),
  ]);

  // Сирий текст, щоб [owner] і [email] не розбирались як ICU-плейсхолдери
  const sections = sectionsSchema.parse(t.raw(`${kind}.sections`));
  const lead = z.string().parse(t.raw(`${kind}.lead`));
  const owner = t("owner");

  // У текстах документів [owner] і [email] підставляються тут
  const fill = (text: string): string =>
    text.replaceAll("[owner]", owner).replaceAll("[email]", LEGAL.email);

  return (
    <article className={styles.article}>
      <header className={styles.header}>
        <h1 className={styles.title}>{t(`${kind}.title`)}</h1>
        <p className={styles.updated}>
          {t("updated", { date: formatDate(LEGAL.updatedAt, locale) })}
        </p>
        <p className={styles.text}>{fill(lead)}</p>
      </header>

      {sections.map((section, index) => (
        <section key={section.title} className={styles.section}>
          <h2 className={styles.heading}>
            {index + 1}. {section.title}
          </h2>

          {/* Індекс як ключ: список статичний, а тексти можуть повторюватись */}
          {section.paragraphs.map((paragraph, paragraphIndex) => (
            <p key={paragraphIndex} className={styles.text}>
              {fill(paragraph)}
            </p>
          ))}

          {section.items && (
            <ul className={styles.list}>
              {section.items.map((item, itemIndex) => (
                <li key={itemIndex}>{fill(item)}</li>
              ))}
            </ul>
          )}

          {section.closing?.map((paragraph, closingIndex) => (
            <p key={closingIndex} className={styles.text}>
              {fill(paragraph)}
            </p>
          ))}
        </section>
      ))}

      <p className={styles.contact}>
        {t("contactLabel")}: {owner},{" "}
        <a href={`mailto:${LEGAL.email}`} className={styles.link}>
          {LEGAL.email}
        </a>
      </p>
    </article>
  );
}
