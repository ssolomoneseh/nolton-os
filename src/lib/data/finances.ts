import type { Currency, Expense, Invoice } from "@/lib/types";
import { todayISO } from "@/lib/dates";

export interface FinanceSummary {
  received: Partial<Record<Currency, number>>;
  outstanding: Partial<Record<Currency, number>>;
  expenses: Partial<Record<Currency, number>>;
  net: Partial<Record<Currency, number>>;
  currencies: Currency[];
}

// Effective status: invoices past their due date that aren't Paid read as Overdue,
// even if the stored status hasn't been updated yet.
export function effectiveInvoiceStatus(invoice: Invoice): Invoice["status"] {
  if (invoice.status === "Paid" || invoice.status === "Draft") return invoice.status;
  if (invoice.due_date < todayISO()) return "Overdue";
  return invoice.status;
}

export function computeFinanceSummary(
  invoices: Invoice[],
  expenses: Expense[]
): FinanceSummary {
  const received: Partial<Record<Currency, number>> = {};
  const outstanding: Partial<Record<Currency, number>> = {};
  const expenseTotals: Partial<Record<Currency, number>> = {};
  const currencySet = new Set<Currency>();

  for (const inv of invoices) {
    currencySet.add(inv.currency);
    const status = effectiveInvoiceStatus(inv);
    if (status === "Paid") {
      received[inv.currency] = (received[inv.currency] ?? 0) + inv.amount;
    } else if (status === "Sent" || status === "Overdue") {
      outstanding[inv.currency] = (outstanding[inv.currency] ?? 0) + inv.amount;
    }
  }

  for (const exp of expenses) {
    currencySet.add(exp.currency);
    expenseTotals[exp.currency] = (expenseTotals[exp.currency] ?? 0) + exp.amount;
  }

  const net: Partial<Record<Currency, number>> = {};
  for (const c of currencySet) {
    net[c] = (received[c] ?? 0) - (expenseTotals[c] ?? 0);
  }

  return {
    received,
    outstanding,
    expenses: expenseTotals,
    net,
    currencies: Array.from(currencySet),
  };
}
