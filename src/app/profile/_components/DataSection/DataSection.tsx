import { getTranslations } from "next-intl/server";
import Section from "@/components/ui/Section/Section";
import DeleteAccountForm from "../DeleteAccountForm/DeleteAccountForm";
import styles from "./DataSection.module.css";

type DataSectionProps = {
  isOwner: boolean;
};

export default async function DataSection({ isOwner }: DataSectionProps) {
  const t = await getTranslations("profile");

  return (
    <>
      <Section title={t("exportTitle")} description={t("exportText")}>
        <a href="/api/export" download className={styles.exportLink}>
          {t("exportButton")}
        </a>
      </Section>

      <Section title={t("dangerTitle")}>
        <DeleteAccountForm isOwner={isOwner} />
      </Section>
    </>
  );
}
