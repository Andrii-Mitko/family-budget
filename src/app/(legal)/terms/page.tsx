import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import LegalDocument from "@/components/legal/LegalDocument/LegalDocument";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("legal");

  return {
    title: `${t("terms.title")} — Family Budget`,
    description: t("terms.description"),
    alternates: { canonical: "/terms" },
  };
}

export default function TermsPage() {
  return <LegalDocument kind="terms" />;
}
