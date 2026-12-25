export const TIME_ZONE = "Europe/Kyiv";

const DEFAULT_LOCALE = "uk-UA";

// Форматтери кешуємо за локаллю, щоб не створювати їх на кожен виклик
const currencyFormatters = new Map<string, Intl.NumberFormat>();

export const formatCurrency = (
  value: number,
  locale: string = DEFAULT_LOCALE,
): string => {
  let formatter = currencyFormatters.get(locale);

  if (!formatter) {
    formatter = new Intl.NumberFormat(locale, {
      style: "currency",
      currency: "UAH",
      currencyDisplay: "narrowSymbol",
      maximumFractionDigits: 0,
    });
    currencyFormatters.set(locale, formatter);
  }

  return formatter.format(value);
};

// Сьогоднішня дата у форматі YYYY-MM-DD за київським часом (en-CA дає саме такий формат)
export const getTodayIso = (): string =>
  new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(new Date());

// YYYY-MM-DD → 27.11.2026 (uk) / 11/27/2026 (en)
export const formatDate = (
  iso: string,
  locale: string = DEFAULT_LOCALE,
): string =>
  new Intl.DateTimeFormat(locale, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    // Дата календарна, UTC не зсуває день
    timeZone: "UTC",
  }).format(new Date(`${iso}T12:00:00Z`));

// YYYY-MM-DD → "10 січня 2027 року" (uk) / "January 10, 2027" (en): дата платежу
export const formatLongDate = (
  iso: string,
  locale: string = DEFAULT_LOCALE,
): string =>
  new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  })
    .format(new Date(`${iso}T12:00:00Z`))
    // Intl скорочує до "2027 р."
    .replace(/ р\.$/, " року");

// YYYY-MM-DD → "понеділок, 7 грудня" (uk) / "Monday, December 7" (en): підпис дня в списках
export const formatDayLabel = (
  iso: string,
  locale: string = DEFAULT_LOCALE,
): string =>
  new Intl.DateTimeFormat(locale, {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(new Date(`${iso}T12:00:00Z`));
