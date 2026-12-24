import type { MetadataRoute } from "next";
import { getLocale, getTranslations } from "next-intl/server";

// Назви мовою сайту на момент встановлення; змінити їх потім може лише перевстановлення
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const [t, locale] = await Promise.all([
    getTranslations("manifest"),
    getLocale(),
  ]);

  return {
    id: "/",
    name: "Family Budget",
    short_name: t("shortName"),
    description: t("description"),
    lang: locale,
    dir: "ltr",
    categories: ["finance", "productivity"],
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#111827",
    theme_color: "#111827",
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
    shortcuts: [
      {
        name: t("addExpense"),
        short_name: t("addExpenseShort"),
        url: "/expenses",
      },
      {
        name: t("statistics"),
        url: "/statistics",
      },
    ],
  };
}
