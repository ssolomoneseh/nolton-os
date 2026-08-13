"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createProject, updateProject } from "@/lib/actions/projects";
import { CURRENCIES } from "@/lib/currency";
import type { Currency, Department, Profile, Project, ProjectFinancials, ProjectStatus } from "@/lib/types";
import { XIcon, PlusIcon } from "@/components/icons";

const STATUSES: ProjectStatus[] = ["Proposal", "Active", "On Hold", "Completed"];

// The trigger button is rendered internally (rather than passed in as a
// render-prop from the caller) so this component can be used directly from
// Server Component pages — a function prop passed from a Server Component
// into a Client Component isn't serializable and crashes the render.
export function ProjectFormModal({
  triggerLabel,
  triggerVariant = "gold",
  team,
  departments,
  project,
  financials,
  currentMemberIds,
}: {
  triggerLabel: string;
  triggerVariant?: "gold" | "secondary";
  team: Profile[];
  departments: Department[];
  project?: Project;
  financials?: ProjectFinancials | null;
  currentMemberIds?: string[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState(project?.name ?? "");
  const [client, setClient] = useState(project?.client ?? "");
  const [status, setStatus] = useState<ProjectStatus>(project?.status ?? "Proposal");
  const [leadId, setLeadId] = useState(project?.lead_id ?? "");
  const [memberIds, setMemberIds] = useState<string[]>(currentMemberIds ?? []);
  const [startDate, setStartDate] = useState(project?.start_date ?? "");
  const [endDate, setEndDate] = useState(project?.end_date ?? "");
  const [description, setDescription] = useState(project?.description ?? "");
  const [departmentId, setDepartmentId] = useState(project?.department_id ?? "");
  const [contractValue, setContractValue] = useState(
    financials?.contract_value != null ? String(financials.contract_value) : ""
  );
  const [currency, setCurrency] = useState<Currency | "">(financials?.currency ?? "");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!name.trim() || !client.trim()) {
      setError("Name and client are required.");
      return;
    }
    setLoading(true);

    const payload = {
      name: name.trim(),
      client: client.trim(),
      status,
      lead_id: leadId || null,
      member_ids: memberIds,
      start_date: startDate || null,
      end_date: endDate || null,
      description: description.trim() || null,
      department_id: departmentId || null,
      contract_value: contractValue ? Number(contractValue) : null,
      currency: (currency || null) as Currency | null,
    };

    const result = project
      ? await updateProject(project.id, payload)
      : await createProject(payload);

    setLoading(false);

    if (result.error) {
      setError(result.error);
      return;
    }

    setOpen(false);
    if (!project && result.projectId) {
      router.push(`/projects/${result.projectId}`);
    } else {
      router.refresh();
    }
  }

  function toggleMember(id: string) {
    setMemberIds((prev) => (prev.includes(id) ? prev.filter((m) => m !== id) : [...prev, id]));
  }

  return (
    <>
      <button onClick={() => setOpen(true)} className={triggerVariant === "secondary" ? "btn-secondary" : "btn-gold"}>
        {triggerVariant === "gold" && <PlusIcon className="w-4 h-4" />}
        {triggerLabel}
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-evergreen-dark/40 backdrop-blur-sm px-4 py-8 overflow-y-auto">
          <div className="card w-full max-w-2xl p-6 my-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-heading font-semibold text-evergreen-dark">
                {project ? "Edit project" : "New project"}
              </h3>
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

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="label">Project name</label>
                  <input className="input" value={name} onChange={(e) => setName(e.target.value)} required />
                </div>
                <div>
                  <label className="label">Client</label>
                  <input className="input" value={client} onChange={(e) => setClient(e.target.value)} required />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="label">Department</label>
                  <select className="input" value={departmentId} onChange={(e) => setDepartmentId(e.target.value)}>
                    <option value="">— No department —</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">Status</label>
                  <select className="input" value={status} onChange={(e) => setStatus(e.target.value as ProjectStatus)}>
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="label">Start date</label>
                  <input type="date" className="input" value={startDate ?? ""} onChange={(e) => setStartDate(e.target.value)} />
                </div>
                <div>
                  <label className="label">End date</label>
                  <input type="date" className="input" value={endDate ?? ""} onChange={(e) => setEndDate(e.target.value)} />
                </div>
              </div>

              <div>
                <label className="label">Project lead</label>
                <select className="input" value={leadId} onChange={(e) => setLeadId(e.target.value)}>
                  <option value="">— None —</option>
                  {team.map((p) => (
                    <option key={p.id} value={p.id}>{p.full_name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="label">Project members</label>
                <div className="flex flex-wrap gap-2">
                  {team.map((p) => (
                    <button
                      type="button"
                      key={p.id}
                      onClick={() => toggleMember(p.id)}
                      className={`rounded-full px-3 py-1 text-xs font-medium border transition ${
                        memberIds.includes(p.id)
                          ? "bg-evergreen text-white border-evergreen"
                          : "bg-white text-evergreen-dark/70 border-evergreen/20 hover:border-evergreen/40"
                      }`}
                    >
                      {p.full_name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="label">Contract value (admin-only)</label>
                  <input
                    type="number"
                    step="0.01"
                    className="input"
                    value={contractValue}
                    onChange={(e) => setContractValue(e.target.value)}
                  />
                </div>
                <div>
                  <label className="label">Currency</label>
                  <select className="input" value={currency} onChange={(e) => setCurrency(e.target.value as Currency)}>
                    <option value="">— Select —</option>
                    {CURRENCIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="label">Description / notes</label>
                <textarea
                  className="input min-h-[80px]"
                  value={description ?? ""}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button type="button" className="btn-secondary" onClick={() => setOpen(false)} disabled={loading}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={loading}>
                  {loading ? "Saving…" : project ? "Save changes" : "Create project"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
