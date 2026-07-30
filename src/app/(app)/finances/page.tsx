import { requireAdmin } from "@/lib/data/profile";
import { createClient } from "@/lib/supabase/server";
import { computeFinanceSummary, effectiveInvoiceStatus } from "@/lib/data/finances";
import { formatDate } from "@/lib/dates";
import { formatCurrency } from "@/lib/currency";
import { EmptyState, ErrorState, Badge } from "@/components/ui";
import { MoneyList } from "@/components/MoneyList";
import { InvoiceFormModal } from "@/components/finances/InvoiceFormModal";
import { ExpenseFormModal } from "@/components/finances/ExpenseFormModal";
import { InvoiceStatusSelect } from "@/components/finances/InvoiceStatusSelect";
import { DeleteInvoiceButton, DeleteExpenseButton } from "@/components/finances/DeleteButtons";
import { PlusIcon } from "@/components/icons";
import type { Expense, Invoice, InvoiceStatus, Project } from "@/lib/types";

export const dynamic = "force-dynamic";

function statusBadgeColor(status: InvoiceStatus): "neutral" | "gold" | "green" | "red" {
  if (status === "Paid") return "green";
  if (status === "Overdue") return "red";
  if (status === "Sent") return "gold";
  return "neutral";
}

export default async function FinancesPage() {
  // Route-level guard: non-admins are redirected before any query runs.
  // The invoices/expenses tables are also RLS-locked to admins at the
  // database level, so a direct API call with a member's token gets nothing.
  await requireAdmin();
  const supabase = createClient();

  const [{ data: invoices, error: invError }, { data: expenses, error: expError }, { data: projects }] =
    await Promise.all([
      supabase.from("invoices").select("*").order("issue_date", { ascending: false }),
      supabase.from("expenses").select("*").order("date", { ascending: false }),
      supabase.from("projects").select("id, name, client"),
    ]);

  if (invError || expError) return <ErrorState message={invError?.message || expError?.message || ""} />;

  const allInvoices = (invoices ?? []) as Invoice[];
  const allExpenses = (expenses ?? []) as Expense[];
  const projectMap = new Map(((projects ?? []) as Pick<Project, "id" | "name">[]).map((p) => [p.id, p.name]));
  const summary = computeFinanceSummary(allInvoices, allExpenses);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-heading font-semibold text-evergreen-dark">Finances</h1>
        <p className="text-sm text-evergreen-dark/60 mt-1">
          Visible to admins only. Totals are kept separate per currency — never mixed.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="card p-5">
          <p className="text-xs font-medium uppercase tracking-wide text-evergreen-dark/50 mb-2">Received</p>
          <MoneyList totals={summary.received} />
        </div>
        <div className="card p-5">
          <p className="text-xs font-medium uppercase tracking-wide text-evergreen-dark/50 mb-2">Outstanding</p>
          <MoneyList totals={summary.outstanding} />
        </div>
        <div className="card p-5">
          <p className="text-xs font-medium uppercase tracking-wide text-evergreen-dark/50 mb-2">Expenses</p>
          <MoneyList totals={summary.expenses} />
        </div>
        <div className="card p-5">
          <p className="text-xs font-medium uppercase tracking-wide text-evergreen-dark/50 mb-2">Net position</p>
          <MoneyList totals={summary.net} />
        </div>
      </div>

      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-heading font-semibold text-evergreen-dark">Invoices</h2>
          <InvoiceFormModal
            projects={(projects ?? []) as Pick<Project, "id" | "name" | "client">[]}
            trigger={(open) => (
              <button onClick={open} className="btn-gold">
                <PlusIcon className="w-4 h-4" />
                New invoice
              </button>
            )}
          />
        </div>
        {allInvoices.length === 0 ? (
          <EmptyState title="No invoices yet" description="Create your first invoice to start tracking receivables." />
        ) : (
          <div className="card overflow-x-auto">
            <table className="w-full text-sm min-w-[800px]">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-evergreen-dark/40 border-b border-evergreen/10">
                  <th className="py-2 px-4">Number</th>
                  <th className="py-2 px-4">Client</th>
                  <th className="py-2 px-4">Project</th>
                  <th className="py-2 px-4">Amount</th>
                  <th className="py-2 px-4">Issue date</th>
                  <th className="py-2 px-4">Due date</th>
                  <th className="py-2 px-4">Status</th>
                  <th className="py-2 px-4 w-8"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-evergreen/5">
                {allInvoices.map((inv) => {
                  const effective = effectiveInvoiceStatus(inv);
                  return (
                    <tr key={inv.id}>
                      <td className="py-2 px-4 font-medium text-evergreen-dark">{inv.number}</td>
                      <td className="py-2 px-4">{inv.client}</td>
                      <td className="py-2 px-4 text-evergreen-dark/60">
                        {inv.project_id ? projectMap.get(inv.project_id) ?? "—" : "—"}
                      </td>
                      <td className="py-2 px-4 font-heading">{formatCurrency(inv.amount, inv.currency)}</td>
                      <td className="py-2 px-4 text-evergreen-dark/60">{formatDate(inv.issue_date)}</td>
                      <td className="py-2 px-4 text-evergreen-dark/60">{formatDate(inv.due_date)}</td>
                      <td className="py-2 px-4">
                        <div className="flex items-center gap-2">
                          <Badge color={statusBadgeColor(effective)}>{effective}</Badge>
                          <InvoiceStatusSelect invoiceId={inv.id} status={inv.status} />
                        </div>
                      </td>
                      <td className="py-2 px-4">
                        <DeleteInvoiceButton invoiceId={inv.id} number={inv.number} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-heading font-semibold text-evergreen-dark">Expenses</h2>
          <ExpenseFormModal
            trigger={(open) => (
              <button onClick={open} className="btn-gold">
                <PlusIcon className="w-4 h-4" />
                New expense
              </button>
            )}
          />
        </div>
        {allExpenses.length === 0 ? (
          <EmptyState title="No expenses recorded yet" />
        ) : (
          <div className="card overflow-x-auto">
            <table className="w-full text-sm min-w-[600px]">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-evergreen-dark/40 border-b border-evergreen/10">
                  <th className="py-2 px-4">Description</th>
                  <th className="py-2 px-4">Category</th>
                  <th className="py-2 px-4">Amount</th>
                  <th className="py-2 px-4">Date</th>
                  <th className="py-2 px-4 w-8"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-evergreen/5">
                {allExpenses.map((exp) => (
                  <tr key={exp.id}>
                    <td className="py-2 px-4">{exp.description}</td>
                    <td className="py-2 px-4 text-evergreen-dark/60">{exp.category}</td>
                    <td className="py-2 px-4 font-heading">{formatCurrency(exp.amount, exp.currency)}</td>
                    <td className="py-2 px-4 text-evergreen-dark/60">{formatDate(exp.date)}</td>
                    <td className="py-2 px-4">
                      <DeleteExpenseButton expenseId={exp.id} description={exp.description} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
