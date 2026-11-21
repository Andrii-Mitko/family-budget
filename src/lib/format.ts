const currencyFormatter = new Intl.NumberFormat("uk-UA", {
  style: "currency",
  currency: "UAH",
});

export const formatCurrency = (value: number): string =>
  currencyFormatter.format(value);
