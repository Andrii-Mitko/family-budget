import { defaultLocale, intlLocales, type Locale } from "@/i18n/config";

// "Залишок з листопада" або "Перевитрата за листопад".
// from — перше число місяця, з якого перейшла сума.
// \u00a0 — нерозривний пробіл: прийменник не лишається в кінці рядка
export function getCarryoverTitle(
  from: string,
  amount: number,
  locale: Locale = defaultLocale,
): string {
  const date = new Date(`${from}T12:00:00Z`);
  const format = (options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat =>
    new Intl.DateTimeFormat(intlLocales[locale], {
      ...options,
      month: "long",
      timeZone: "UTC",
    });

  // "листопад"
  const month = format({}).format(date);

  if (locale === "en") {
    return amount >= 0
      ? `Balance from\u00a0${month}`
      : `Overspend in\u00a0${month}`;
  }

  // Родовий відмінок Intl дає лише разом із числом: "1 листопада"
  const monthGenitive = format({ day: "numeric" })
    .formatToParts(date)
    .find((part) => part.type === "month")?.value;

  return amount >= 0
    ? `Залишок з\u00a0${monthGenitive ?? month}`
    : `Перевитрата за\u00a0${month}`;
}
