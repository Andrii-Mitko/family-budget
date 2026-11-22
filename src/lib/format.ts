export const TIME_ZONE = "Europe/Kyiv";

const currencyFormatter = new Intl.NumberFormat("uk-UA", {
  style: "currency",
  currency: "UAH",
  maximumFractionDigits: 0,
});

export const formatCurrency = (value: number): string =>
  currencyFormatter.format(value);

// Сьогоднішня дата у форматі YYYY-MM-DD за київським часом (en-CA дає саме такий формат)
export const getTodayIso = (): string =>
  new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(new Date());

// YYYY-MM-DD → DD.MM.YYYY
export const formatDate = (iso: string): string => {
  const [year, month, day] = iso.split("-");
  return `${day}.${month}.${year}`;
};
