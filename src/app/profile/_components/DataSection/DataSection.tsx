import { getTranslations } from "next-intl/server";
import Section from "@/components/ui/Section/Section";
import styles from "./DataSection.module.css";

export default async function DataSection() {
  const t = await getTranslations("profile");

  return (
    <Section title={t("exportTitle")} description={t("exportText")}>
      <a href="/api/export" download className={styles.exportLink}>
        {t("exportButton")}
      </a>
    </Section>
  );
}
