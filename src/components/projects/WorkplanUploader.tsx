"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { ExtractedActivity, Profile, TaskPriority } from "@/lib/types";
import { matchTeamMemberByName } from "@/lib/workplan/match-name";
import { UploadIcon, TrashIcon } from "@/components/icons";

interface ReviewRow extends ExtractedActivity {
  key: string;
  include: boolean;
  assignee_id: string | null;
}

const PRIORITIES: TaskPriority[] = ["Low", "Med", "High"];

export function WorkplanUploader({
  projectId,
  team,
  hasExistingTasks,
}: {
  projectId: string;
  team: Profile[];
  hasExistingTasks: boolean;
}) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [mode, setMode] = useState<"add" | "replace_unstarted">("add");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [rows, setRows] = useState<ReviewRow[] | null>(null);
  const [storagePath, setStoragePath] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [bulkAssignee, setBulkAssignee] = useState("");
  const [confirming, setConfirming] = useState(false);

  async function handleUpload() {
    if (!file) return;
    setUploading(true);
    setError(null);

    const formData = new FormData();
    formData.append("file", file);
    formData.append("project_id", projectId);

    try {
      const res = await fetch("/api/workplan/extract", { method: "POST", body: formData });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to extract the workplan.");
      }

      const activities: ExtractedActivity[] = data.activities;
      const reviewRows: ReviewRow[] = activities.map((a, i) => ({
        ...a,
        key: `${i}-${a.activity_title}`,
        include: true,
        assignee_id: matchTeamMemberByName(a.suggested_assignee_name, team),
      }));

      setRows(reviewRows);
      setStoragePath(data.storage_path);
      setFileName(data.file_name);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setUploading(false);
    }
  }

  function updateRow(key: string, patch: Partial<ReviewRow>) {
    setRows((prev) => prev && prev.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  }

  function applyBulkAssign() {
    if (!bulkAssignee) return;
    setRows((prev) => prev && prev.map((r) => (r.include ? { ...r, assignee_id: bulkAssignee } : r)));
  }

  function toggleAll(include: boolean) {
    setRows((prev) => prev && prev.map((r) => ({ ...r, include })));
  }

  async function handleConfirm() {
    if (!rows || !storagePath || !fileName) return;
    setConfirming(true);
    setError(null);

    const selected = rows.filter((r) => r.include);

    try {
      const res = await fetch("/api/workplan/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          project_id: projectId,
          storage_path: storagePath,
          file_name: fileName,
          mode,
          activities: selected.map((r) => ({
            workstream: r.workstream,
            activity_title: r.activity_title,
            description: r.description,
            assignee_id: r.assignee_id,
            start_date: r.start_date,
            due_date: r.due_date,
            deliverable: r.deliverable,
            priority: r.priority,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to import activities.");

      router.push(`/projects/${projectId}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setConfirming(false);
    }
  }

  if (!rows) {
    return (
      <div className="card p-6 max-w-xl space-y-4">
        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2">
            {error}
          </div>
        )}

        <div>
          <label className="label">Workplan file</label>
          <input
            ref={fileInputRef}
            type="file"
            accept=".docx,.xlsx,.xls,.csv,.pdf"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="input"
          />
          <p className="text-xs text-evergreen-dark/40 mt-1">.docx, .xlsx, .csv, or .pdf — up to 20MB.</p>
        </div>

        {hasExistingTasks && (
          <div>
            <label className="label">This project already has tasks</label>
            <div className="space-y-2">
              <label className="flex items-start gap-2 text-sm">
                <input
                  type="radio"
                  checked={mode === "add"}
                  onChange={() => setMode("add")}
                  className="mt-1"
                />
                <span>
                  <span className="font-medium">Add new activities only</span> — keep all existing tasks
                  untouched and append what's newly extracted.
                </span>
              </label>
              <label className="flex items-start gap-2 text-sm">
                <input
                  type="radio"
                  checked={mode === "replace_unstarted"}
                  onChange={() => setMode("replace_unstarted")}
                  className="mt-1"
                />
                <span>
                  <span className="font-medium">Replace unstarted tasks</span> — remove tasks still marked
                  "To Do" and replace them with this upload. Tasks already "In Progress" or "Done" are
                  never touched.
                </span>
              </label>
            </div>
          </div>
        )}

        <button onClick={handleUpload} disabled={!file || uploading} className="btn-gold">
          <UploadIcon className="w-4 h-4" />
          {uploading ? "Reading document…" : "Extract activities"}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2">
          {error}
        </div>
      )}

      <div className="card p-4 flex items-center justify-between flex-wrap gap-3">
        <p className="text-sm text-evergreen-dark/70">
          Found <span className="font-medium">{rows.length}</span> activities in{" "}
          <span className="font-medium">{fileName}</span>. Review, edit, and select what to import.
        </p>
        <div className="flex items-center gap-2 flex-wrap">
          <select className="input !w-auto" value={bulkAssignee} onChange={(e) => setBulkAssignee(e.target.value)}>
            <option value="">Bulk-assign selected to…</option>
            {team.map((p) => (
              <option key={p.id} value={p.id}>{p.full_name}</option>
            ))}
          </select>
          <button onClick={applyBulkAssign} disabled={!bulkAssignee} className="btn-secondary">
            Apply
          </button>
          <button onClick={() => toggleAll(true)} className="text-xs text-evergreen-dark/50 hover:text-evergreen-dark">
            Select all
          </button>
          <button onClick={() => toggleAll(false)} className="text-xs text-evergreen-dark/50 hover:text-evergreen-dark">
            Deselect all
          </button>
        </div>
      </div>

      <div className="card overflow-x-auto">
        <table className="w-full text-sm min-w-[900px]">
          <thead>
            <tr className="text-left text-xs uppercase tracking-wide text-evergreen-dark/40 border-b border-evergreen/10">
              <th className="py-2 px-3 w-8"></th>
              <th className="py-2 px-3">Workstream</th>
              <th className="py-2 px-3 min-w-[220px]">Activity</th>
              <th className="py-2 px-3">Assignee</th>
              <th className="py-2 px-3">Due date</th>
              <th className="py-2 px-3">Priority</th>
              <th className="py-2 px-3">Deliverable</th>
              <th className="py-2 px-3 w-8"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-evergreen/5">
            {rows.map((r) => (
              <tr key={r.key} className={r.include ? "" : "opacity-40"}>
                <td className="py-2 px-3">
                  <input
                    type="checkbox"
                    checked={r.include}
                    onChange={(e) => updateRow(r.key, { include: e.target.checked })}
                  />
                </td>
                <td className="py-2 px-3">
                  <input
                    className="input !py-1"
                    value={r.workstream ?? ""}
                    onChange={(e) => updateRow(r.key, { workstream: e.target.value || null })}
                  />
                </td>
                <td className="py-2 px-3">
                  <input
                    className="input !py-1"
                    value={r.activity_title}
                    onChange={(e) => updateRow(r.key, { activity_title: e.target.value })}
                  />
                </td>
                <td className="py-2 px-3">
                  <select
                    className="input !py-1"
                    value={r.assignee_id ?? ""}
                    onChange={(e) => updateRow(r.key, { assignee_id: e.target.value || null })}
                  >
                    <option value="">— Unassigned —</option>
                    {team.map((p) => (
                      <option key={p.id} value={p.id}>{p.full_name}</option>
                    ))}
                  </select>
                </td>
                <td className="py-2 px-3">
                  <input
                    type="date"
                    className="input !py-1"
                    value={r.due_date ?? ""}
                    onChange={(e) => updateRow(r.key, { due_date: e.target.value || null })}
                  />
                </td>
                <td className="py-2 px-3">
                  <select
                    className="input !py-1"
                    value={r.priority}
                    onChange={(e) => updateRow(r.key, { priority: e.target.value as TaskPriority })}
                  >
                    {PRIORITIES.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </td>
                <td className="py-2 px-3 text-center">
                  <input
                    type="checkbox"
                    checked={r.deliverable}
                    onChange={(e) => updateRow(r.key, { deliverable: e.target.checked })}
                  />
                </td>
                <td className="py-2 px-3">
                  <button
                    onClick={() => setRows((prev) => prev && prev.filter((x) => x.key !== r.key))}
                    className="text-evergreen-dark/30 hover:text-red-600"
                  >
                    <TrashIcon className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex justify-end gap-3">
        <button className="btn-secondary" onClick={() => setRows(null)} disabled={confirming}>
          Start over
        </button>
        <button className="btn-primary" onClick={handleConfirm} disabled={confirming}>
          {confirming
            ? "Creating tasks…"
            : `Create ${rows.filter((r) => r.include).length} task${rows.filter((r) => r.include).length !== 1 ? "s" : ""}`}
        </button>
      </div>
    </div>
  );
}
