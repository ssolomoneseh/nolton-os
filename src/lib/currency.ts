import type { Currency } from "@/lib/types";

const SYMBOLS: Record<Currency, string> = {
  USD: "$",
  NGN: "₦",
  GBP: "£",
  EUR: "€",
  KES: "KSh",
};

export function formatCurrency(amount: number, currency: Currency): string {
  const symbol = SYMBOLS[currency] ?? currency;
  const formatted = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
  return `${symbol}${formatted}`;
}

// Totals are always grouped per currency and never summed across currencies.
export function totalsByCurrency<T extends { amount: number; currency: Currency }>(
  items: T[]
): Partial<Record<Currency, number>> {
  const totals: Partial<Record<Currency, number>> = {};
  for (const item of items) {
    totals[item.currency] = (totals[item.currency] ?? 0) + item.amount;
  }
  return totals;
}

export const CURRENCIES: Currency[] = ["USD", "NGN", "GBP", "EUR", "KES"];
