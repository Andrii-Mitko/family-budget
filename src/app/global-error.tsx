"use client";

import { useEffect, useSyncExternalStore } from "react";
import { TriangleAlert } from "lucide-react";
import Button from "@/components/ui/Button/Button";
import ButtonLink from "@/components/ui/Button/ButtonLink";
import StatusScreen from "@/components/ui/StatusScreen/StatusScreen";
import {
  defaultLocale,
  isLocale,
  LOCALE_COOKIE,
  type Locale,
} from "@/i18n/config";
import { reportBoundaryError } from "@/lib/error-boundary";
import type { ErrorPageProps } from "@/types/error-page";
import { zakon } from "./fonts";
import "./globals.css";

// Ця сторінка замінює кореневий layout разом із провайдером перекладів,
// тому тексти лежать тут, а мову беремо з cookie
const texts: Record<
  Locale,
  { title: string; text: string; retry: string; home: string }
> = {
  uk: {
    title: "Щось пішло не так",
    text: "Сайт не зміг завантажитися. Спробуйте ще раз за хвилину.",
    retry: "Спробувати ще раз",
    home: "На головну",
  },
  en: {
    title: "Something went wrong",
    text: "The site couldn’t load. Please try again in a minute.",
    retry: "Try again",
    home: "Go home",
  },
};

const readLocale = (): Locale => {
  const prefix = `${LOCALE_COOKIE}=`;
  const value = document.cookie
    .split("; ")
    .find((item) => item.startsWith(prefix))
    ?.slice(prefix.length);

  return isLocale(value) ? value : defaultLocale;
};

// Cookie не змінюється, поки відкрита сторінка помилки
const subscribe = () => () => {};

export default function GlobalError({ error, retry }: ErrorPageProps) {
  const locale = useSyncExternalStore(
    subscribe,
    readLocale,
    () => defaultLocale,
  );
  const t = texts[locale];

  useEffect(() => {
    reportBoundaryError(error);
  }, [error]);

  return (
    <html lang={locale} className={zakon.variable}>
      <body>
        <title>{`${t.title} — Family Budget`}</title>
        <StatusScreen
          icon={<TriangleAlert size={44} strokeWidth={1.7} />}
          title={t.title}
          text={t.text}
        >
          <Button type="button" onClick={retry}>
            {t.retry}
          </Button>
          <ButtonLink href="/" variant="secondary">
            {t.home}
          </ButtonLink>
        </StatusScreen>
      </body>
    </html>
  );
}
