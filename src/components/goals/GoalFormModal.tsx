"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createGoal } from "@/lib/actions/goals";
import type { Profile } from "@/lib/types";
import { XIcon, PlusIcon } from "@/components/icons";

function currentQuarterLabel(): string {
  const now = new Date();
  const q = Math.floor(now.getUTCMonth() / 3) + 1;
  return `Q${q} ${now.getUTCFullYear()}`;
}

// Renders its own trigger button so it can be used directly from a Server
// Component page — see ProjectFormModal for why.
export function GoalFormModal({
  team,
}: {
  team: Profile[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [metricUnit, setMetricUnit] = useState("");
  const [target, setTarget] = useState("");
  const [currentValue, setCurrentValue] = useState("0");
  const [quarter, setQuarter] = useState(currentQuarterLabel());
  const [ownerId, setOwnerId] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!title.trim() || !metricUnit.trim() || !target || !quarter.trim()) {
      setError("Title, metric unit, target, and quarter are required.");
      return;
    }
    setLoading(true);

    const result = await createGoal({
      title: title.trim(),
      metric_unit: metricUnit.trim(),
      target: Number(target),
      current_value: Number(currentValue) || 0,
      quarter: quarter.trim(),
      owner_id: ownerId || null,
    });

    setLoading(false);
    if (result.error) {
      setError(result.error);
      return;
    }

    setOpen(false);
    setTitle("");
    setMetricUnit("");
    setTarget("");
    setCurrentValue("0");
    setOwnerId("");
    router.refresh();
  }

  return (
    <>
      <button onClick={() => setOpen(true)} className="btn-gold">
        <PlusIcon className="w-4 h-4" />
        New goal
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-evergreen-dark/40 backdrop-blur-sm px-4">
          <div className="card w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-heading font-semibold text-evergreen-dark">New goal</h3>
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
                <label className="label">Title</label>
                <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Metric unit</label>
                  <input className="input" value={metricUnit} onChange={(e) => setMetricUnit(e.target.value)} placeholder="e.g. clients, $, %" required />
                </div>
                <div>
                  <label className="label">Quarter</label>
                  <input className="input" value={quarter} onChange={(e) => setQuarter(e.target.value)} required />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Target</label>
                  <input type="number" step="0.01" className="input" value={target} onChange={(e) => setTarget(e.target.value)} required />
                </div>
                <div>
                  <label className="label">Current value</label>
                  <input type="number" step="0.01" className="input" value={currentValue} onChange={(e) => setCurrentValue(e.target.value)} />
                </div>
              </div>
              <div>
                <label className="label">Owner</label>
                <select className="input" value={ownerId} onChange={(e) => setOwnerId(e.target.value)}>
                  <option value="">— Unassigned —</option>
                  {team.map((p) => (
                    <option key={p.id} value={p.id}>{p.full_name}</option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" className="btn-secondary" onClick={() => setOpen(false)} disabled={loading}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={loading}>
                  {loading ? "Saving…" : "Create goal"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
