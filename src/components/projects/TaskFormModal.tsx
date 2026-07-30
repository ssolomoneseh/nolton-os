"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { createTask, updateTask } from "@/lib/actions/tasks";
import type { Profile, Task, TaskPriority } from "@/lib/types";
import { XIcon } from "@/components/icons";

const PRIORITIES: TaskPriority[] = ["Low", "Med", "High"];

export function TaskFormModal({
  trigger,
  projectId,
  team,
  task,
}: {
  trigger: (open: () => void) => ReactNode;
  projectId: string;
  team: Profile[];
  task?: Task;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState(task?.title ?? "");
  const [description, setDescription] = useState(task?.description ?? "");
  const [assigneeId, setAssigneeId] = useState(task?.assignee_id ?? "");
  const [dueDate, setDueDate] = useState(task?.due_date ?? "");
  const [priority, setPriority] = useState<TaskPriority>(task?.priority ?? "Med");
  const [workstream, setWorkstream] = useState(task?.workstream ?? "");
  const [isDeliverable, setIsDeliverable] = useState(task?.is_deliverable ?? false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!title.trim()) {
      setError("Title is required.");
      return;
    }
    setLoading(true);

    const payload = {
      title: title.trim(),
      description: description.trim() || null,
      assignee_id: assigneeId || null,
      due_date: dueDate || null,
      priority,
      workstream: workstream.trim() || null,
      is_deliverable: isDeliverable,
    };

    const result = task
      ? await updateTask(task.id, projectId, payload)
      : await createTask({ project_id: projectId, ...payload });

    setLoading(false);

    if (result.error) {
      setError(result.error);
      return;
    }

    setOpen(false);
    if (!task) {
      setTitle("");
      setDescription("");
      setAssigneeId("");
      setDueDate("");
      setWorkstream("");
      setIsDeliverable(false);
      setPriority("Med");
    }
    router.refresh();
  }

  return (
    <>
      {trigger(() => setOpen(true))}
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-evergreen-dark/40 backdrop-blur-sm px-4 py-8 overflow-y-auto">
          <div className="card w-full max-w-lg p-6 my-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-heading font-semibold text-evergreen-dark">
                {task ? "Edit task" : "Add task"}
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

              <div>
                <label className="label">Title</label>
                <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} required />
              </div>

              <div>
                <label className="label">Description</label>
                <textarea className="input min-h-[70px]" value={description ?? ""} onChange={(e) => setDescription(e.target.value)} />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="label">Assignee</label>
                  <select className="input" value={assigneeId} onChange={(e) => setAssigneeId(e.target.value)}>
                    <option value="">— Unassigned —</option>
                    {team.map((p) => (
                      <option key={p.id} value={p.id}>{p.full_name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">Due date</label>
                  <input type="date" className="input" value={dueDate ?? ""} onChange={(e) => setDueDate(e.target.value)} />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="label">Priority</label>
                  <select className="input" value={priority} onChange={(e) => setPriority(e.target.value as TaskPriority)}>
                    {PRIORITIES.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">Workstream / phase</label>
                  <input className="input" value={workstream ?? ""} onChange={(e) => setWorkstream(e.target.value)} placeholder="e.g. Phase 1" />
                </div>
              </div>

              <label className="flex items-center gap-2 text-sm text-evergreen-dark/80">
                <input
                  type="checkbox"
                  checked={isDeliverable}
                  onChange={(e) => setIsDeliverable(e.target.checked)}
                  className="rounded border-evergreen/30"
                />
                This is a client deliverable
              </label>

              <div className="flex justify-end gap-3 pt-2">
                <button type="button" className="btn-secondary" onClick={() => setOpen(false)} disabled={loading}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={loading}>
                  {loading ? "Saving…" : task ? "Save changes" : "Add task"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
