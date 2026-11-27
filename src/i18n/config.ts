export const locales = ["uk", "en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "uk";
export const LOCALE_COOKIE = "locale";

export function isLocale(value: string | undefined): value is Locale {
  return locales.some((locale) => locale === value);
}

// Мова інтерфейсу → тег для Intl (дати, суми)
export const intlLocales: Record<Locale, string> = {
  uk: "uk-UA",
  en: "en-US",
};
