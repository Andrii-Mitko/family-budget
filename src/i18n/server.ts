import { getLocale } from "next-intl/server";
import { defaultLocale, intlLocales, isLocale } from "@/i18n/config";

// Тег для Intl (uk-UA / en-US) за поточною мовою інтерфейсу
export async function getIntlLocale(): Promise<string> {
  const locale = await getLocale();

  return intlLocales[isLocale(locale) ? locale : defaultLocale];
}
