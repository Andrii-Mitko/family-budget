import { getLocale } from "next-intl/server";
import {
  defaultLocale,
  intlLocales,
  isLocale,
  type Locale,
} from "@/i18n/config";

// Поточна мова інтерфейсу: uk або en
export async function getAppLocale(): Promise<Locale> {
  const locale = await getLocale();

  return isLocale(locale) ? locale : defaultLocale;
}

// Тег для Intl (uk-UA / en-US) за поточною мовою інтерфейсу
export async function getIntlLocale(): Promise<string> {
  return intlLocales[await getAppLocale()];
}
