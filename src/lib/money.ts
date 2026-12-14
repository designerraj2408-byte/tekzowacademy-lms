/**
 * Money is stored in minor units (paise for INR) as integers.
 * Format for display only; never do arithmetic on formatted values.
 */
export function formatMoney(minor: number, currency = "INR", locale = "en-IN"): string {
  const amount = minor / 100;
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export type PriceDisplay =
  | { kind: "unset" }
  | { kind: "free" }
  | { kind: "paid"; current: string; original: string | null; discountPercent: number | null };

export function priceDisplay(
  priceMinor: number | null | undefined,
  saleMinor: number | null | undefined,
  currency: string | null | undefined,
): PriceDisplay {
  if (priceMinor == null) return { kind: "unset" };
  const cur = currency ?? "INR";
  const effective = saleMinor ?? priceMinor;
  if (effective === 0) return { kind: "free" };
  const onSale = saleMinor != null && saleMinor < priceMinor;
  return {
    kind: "paid",
    current: formatMoney(effective, cur),
    original: onSale ? formatMoney(priceMinor, cur) : null,
    discountPercent: onSale && priceMinor > 0 ? Math.round(((priceMinor - saleMinor) / priceMinor) * 100) : null,
  };
}
