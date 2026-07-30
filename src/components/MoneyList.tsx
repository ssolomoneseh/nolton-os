import type { Currency } from "@/lib/types";
import { formatCurrency } from "@/lib/currency";

export function MoneyList({
  totals,
}: {
  totals: Partial<Record<Currency, number>>;
}) {
  const entries = Object.entries(totals) as [Currency, number][];
  if (entries.length === 0) {
    return <span className="text-evergreen-dark/40">—</span>;
  }
  return (
    <div className="space-y-0.5">
      {entries.map(([currency, amount]) => (
        <div key={currency} className="font-heading">
          {formatCurrency(amount, currency)}
        </div>
      ))}
    </div>
  );
}
