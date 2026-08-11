"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createInvoice } from "@/lib/actions/finances";
import { CURRENCIES } from "@/lib/currency";
import { todayISO } from "@/lib/dates";
import type { Currency, InvoiceStatus, Project } from "@/lib/types";
import { XIcon, PlusIcon } from "@/components/icons";

const STATUSES: InvoiceStatus[] = ["Draft", "Sent", "Paid", "Overdue"];

// Renders its own trigger button so it can be used directly from a Server
// Component page — see ProjectFormModal for why.
export function InvoiceFormModal({
  projects,
}: {
  projects: Pick<Project, "id" | "name" | "client">[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [client, setClient] = useState("");
  const [projectId, setProjectId] = useState("");
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState<Currency>("USD");
  const [issueDate, setIssueDate] = useState(todayISO());
  const [dueDate, setDueDate] = useState("");
  const [status, setStatus] = useState<InvoiceStatus>("Draft");
  const [description, setDescription] = useState("");

  function handleProjectChange(id: string) {
    setProjectId(id);
    const p = projects.find((pr) => pr.id === id);
    if (p) setClient(p.client);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!client.trim() || !amount || !dueDate) {
      setError("Client, amount, and due date are required.");
      return;
    }
    setLoading(true);

    const result = await createInvoice({
      client: client.trim(),
      project_id: projectId || null,
      amount: Number(amount),
      currency,
      issue_date: issueDate,
      due_date: dueDate,
      status,
      description: description.trim() || null,
    });

    setLoading(false);
    if (result.error) {
      setError(result.error);
      return;
    }

    setOpen(false);
    setClient("");
    setProjectId("");
    setAmount("");
    setDueDate("");
    setDescription("");
    setStatus("Draft");
    router.refresh();
  }

  return (
    <>
      <button onClick={() => setOpen(true)} className="btn-gold">
        <PlusIcon className="w-4 h-4" />
        New invoice
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-evergreen-dark/40 backdrop-blur-sm px-4 py-8 overflow-y-auto">
          <div className="card w-full max-w-lg p-6 my-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-heading font-semibold text-evergreen-dark">New invoice</h3>
              <button onClick={() => setOpen(false)} className="text-evergreen-dark/40 hover:text-evergreen-dark">
                <XIcon className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2">
                  {error}
                </div>
              )}
              <div>
                <label className="label">Linked project (optional)</label>
                <select className="input" value={projectId} onChange={(e) => handleProjectChange(e.target.value)}>
                  <option value="">— None —</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Client</label>
                <input className="input" value={client} onChange={(e) => setClient(e.target.value)} required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Amount</label>
                  <input type="number" step="0.01" className="input" value={amount} onChange={(e) => setAmount(e.target.value)} required />
                </div>
                <div>
                  <label className="label">Currency</label>
                  <select className="input" value={currency} onChange={(e) => setCurrency(e.target.value as Currency)}>
                    {CURRENCIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Issue date</label>
                  <input type="date" className="input" value={issueDate} onChange={(e) => setIssueDate(e.target.value)} required />
                </div>
                <div>
                  <label className="label">Due date</label>
                  <input type="date" className="input" value={dueDate} onChange={(e) => setDueDate(e.target.value)} required />
                </div>
              </div>
              <div>
                <label className="label">Status</label>
                <select className="input" value={status} onChange={(e) => setStatus(e.target.value as InvoiceStatus)}>
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Description of services</label>
                <textarea className="input min-h-[60px]" value={description} onChange={(e) => setDescription(e.target.value)} />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" className="btn-secondary" onClick={() => setOpen(false)} disabled={loading}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={loading}>
                  {loading ? "Saving…" : "Create invoice"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
