/** Prices come from the server in paise. */
export const priceText = (paise: number, currency = "INR") =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 0 }).format(
    paise / 100,
  );

export const termText = (months: number | null, name: string) =>
  months === null ? name : months === 1 ? "1 month" : `${months} months`;
