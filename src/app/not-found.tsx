import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { SearchX } from "lucide-react";
import ButtonLink from "@/components/ui/Button/ButtonLink";
import StatusScreen from "@/components/ui/StatusScreen/StatusScreen";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("notFound");

  return { title: `${t("title")} — Family Budget` };
}

export default async function NotFound() {
  const t = await getTranslations("notFound");

  return (
    <StatusScreen
      icon={<SearchX size={44} strokeWidth={1.7} />}
      title={t("title")}
      text={t("text")}
    >
      <ButtonLink href="/">{t("home")}</ButtonLink>
    </StatusScreen>
  );
}
