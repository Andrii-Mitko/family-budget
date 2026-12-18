"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { TriangleAlert } from "lucide-react";
import Button from "@/components/ui/Button/Button";
import ButtonLink from "@/components/ui/Button/ButtonLink";
import StatusScreen from "@/components/ui/StatusScreen/StatusScreen";
import { getErrorDigest, reportBoundaryError } from "@/lib/error-boundary";
import type { ErrorPageProps } from "@/types/error-page";

export default function ErrorPage({ error, retry }: ErrorPageProps) {
  const t = useTranslations("errorPage");
  const digest = getErrorDigest(error);

  useEffect(() => {
    reportBoundaryError(error);
  }, [error]);

  return (
    <StatusScreen
      icon={<TriangleAlert size={44} strokeWidth={1.7} />}
      title={t("title")}
      text={t("text")}
      note={digest ? t("code", { digest }) : undefined}
    >
      <Button type="button" onClick={retry}>
        {t("retry")}
      </Button>
      <ButtonLink href="/" variant="secondary">
        {t("home")}
      </ButtonLink>
    </StatusScreen>
  );
}
