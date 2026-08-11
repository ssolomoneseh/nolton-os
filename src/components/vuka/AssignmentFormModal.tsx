"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createAssignment, updateAssignment } from "@/lib/actions/vuka";
import { XIcon, PlusIcon } from "@/components/icons";
import type { SubmissionType, VukaAssignment, VukaModule } from "@/lib/types";

const SUBMISSION_TYPES: { value: SubmissionType; label: string }[] = [
  { value: "file", label: "File upload" },
  { value: "link", label: "Link" },
  { value: "text", label: "Written response" },
];

export function AssignmentFormModal({
  assignment,
  modules,
  defaultModuleId,
}: {
  assignment?: VukaAssignment;
  modules: VukaModule[];
  defaultModuleId?: string | null;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState(assignment?.title ?? "");
  const [description, setDescription] = useState(assignment?.description ?? "");
  const [moduleId, setModuleId] = useState(assignment?.module_id ?? defaultModuleId ?? "");
  const [dueAt, setDueAt] = useState(assignment ? assignment.due_at.slice(0, 16) : "");
  const [points, setPoints] = useState(assignment?.points ?? 100);
  const [submissionType, setSubmissionType] = useState<SubmissionType>(assignment?.submission_type ?? "file");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const input = {
      title: title.trim(),
      description: description.trim() || null,
      module_id: moduleId || null,
      due_at: new Date(dueAt).toISOString(),
      points: Number(points),
      submission_type: submissionType,
    };

    const result = assignment ? await updateAssignment(assignment.id, input) : await createAssignment(input);
    setLoading(false);

    if (result.error) {
      setError(result.error);
      return;
    }

    setOpen(false);
    router.refresh();
  }

  return (
    <>
      <button onClick={() => setOpen(true)} className={assignment ? "btn-secondary !py-1 !px-3 text-xs" : "btn-secondary"}>
        {assignment ? (
          "Edit"
        ) : (
          <>
            <PlusIcon className="w-4 h-4" />
            New assignment
          </>
        )}
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-evergreen-dark/40 backdrop-blur-sm px-4">
          <div className="card w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-heading font-semibold text-evergreen-dark">
                {assignment ? "Edit assignment" : "New assignment"}
              </h3>
              <button onClick={() => setOpen(false)} className="text-evergreen-dark/40 hover:text-evergreen-dark">
                <XIcon className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2">{error}</div>
              )}
              <div>
                <label className="label">Title</label>
                <input required className="input" value={title} onChange={(e) => setTitle(e.target.value)} />
              </div>
              <div>
                <label className="label">Description</label>
                <textarea rows={3} className="input" value={description} onChange={(e) => setDescription(e.target.value)} />
              </div>
              <div>
                <label className="label">Module</label>
                <select className="input" value={moduleId} onChange={(e) => setModuleId(e.target.value)}>
                  <option value="">— No module —</option>
                  {modules.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.title}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Due</label>
                  <input
                    type="datetime-local"
                    required
                    className="input"
                    value={dueAt}
                    onChange={(e) => setDueAt(e.target.value)}
                  />
                </div>
                <div>
                  <label className="label">Points</label>
                  <input
                    type="number"
                    min={0}
                    className="input"
                    value={points}
                    onChange={(e) => setPoints(Number(e.target.value))}
                  />
                </div>
              </div>
              <div>
                <label className="label">Submission type</label>
                <select
                  className="input"
                  value={submissionType}
                  onChange={(e) => setSubmissionType(e.target.value as SubmissionType)}
                >
                  {SUBMISSION_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" className="btn-secondary" onClick={() => setOpen(false)} disabled={loading}>
                  Close
                </button>
                <button type="submit" className="btn-primary" disabled={loading}>
                  {loading ? "Saving…" : assignment ? "Save changes" : "Create assignment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
