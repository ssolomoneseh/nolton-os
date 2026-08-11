"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createMeeting } from "@/lib/actions/meetings";
import type { Profile, Project } from "@/lib/types";
import { XIcon, PlusIcon, TrashIcon } from "@/components/icons";

// Renders its own trigger button so it can be used directly from a Server
// Component page — see ProjectFormModal for why.
export function MeetingFormModal({
  team,
  projects,
  defaultDate,
}: {
  team: Profile[];
  projects: Pick<Project, "id" | "name">[];
  defaultDate?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState("");
  const [date, setDate] = useState(defaultDate ?? "");
  const [startTime, setStartTime] = useState("");
  const [location, setLocation] = useState("");
  const [agenda, setAgenda] = useState("");
  const [projectId, setProjectId] = useState("");
  const [attendeeIds, setAttendeeIds] = useState<string[]>([]);
  const [externalNames, setExternalNames] = useState<string[]>([]);

  function toggleAttendee(id: string) {
    setAttendeeIds((prev) => (prev.includes(id) ? prev.filter((a) => a !== id) : [...prev, id]));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!title.trim() || !date) {
      setError("Title and date are required.");
      return;
    }
    setLoading(true);

    const result = await createMeeting({
      title: title.trim(),
      date,
      start_time: startTime || null,
      location: location.trim() || null,
      agenda: agenda.trim() || null,
      project_id: projectId || null,
      attendee_user_ids: attendeeIds,
      attendee_external_names: externalNames,
    });

    setLoading(false);
    if (result.error) {
      setError(result.error);
      return;
    }

    setOpen(false);
    setTitle("");
    setStartTime("");
    setLocation("");
    setAgenda("");
    setProjectId("");
    setAttendeeIds([]);
    setExternalNames([]);
    router.refresh();
  }

  return (
    <>
      <button onClick={() => setOpen(true)} className="btn-gold">
        <PlusIcon className="w-4 h-4" />
        New meeting
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-evergreen-dark/40 backdrop-blur-sm px-4 py-8 overflow-y-auto">
          <div className="card w-full max-w-lg p-6 my-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-heading font-semibold text-evergreen-dark">New meeting</h3>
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
                  <label className="label">Date</label>
                  <input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} required />
                </div>
                <div>
                  <label className="label">Time</label>
                  <input type="time" className="input" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
                </div>
              </div>
              <div>
                <label className="label">Location / link</label>
                <input className="input" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Zoom link or office address" />
              </div>
              <div>
                <label className="label">Linked project (optional)</label>
                <select className="input" value={projectId} onChange={(e) => setProjectId(e.target.value)}>
                  <option value="">— None (company-wide) —</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
                {projectId && (
                  <p className="text-xs text-evergreen-dark/40 mt-1">
                    Only people on this project will see the agenda below. Everyone else sees the title and time only.
                  </p>
                )}
              </div>
              <div>
                <label className="label">Agenda / notes</label>
                <textarea className="input min-h-[70px]" value={agenda} onChange={(e) => setAgenda(e.target.value)} />
              </div>
              <div>
                <label className="label">Attendees (team)</label>
                <div className="flex flex-wrap gap-2">
                  {team.map((p) => (
                    <button
                      type="button"
                      key={p.id}
                      onClick={() => toggleAttendee(p.id)}
                      className={`rounded-full px-3 py-1 text-xs font-medium border transition ${
                        attendeeIds.includes(p.id)
                          ? "bg-evergreen text-white border-evergreen"
                          : "bg-white text-evergreen-dark/70 border-evergreen/20 hover:border-evergreen/40"
                      }`}
                    >
                      {p.full_name}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="label">External attendees</label>
                <div className="space-y-2">
                  {externalNames.map((name, i) => (
                    <div key={i} className="flex gap-2">
                      <input
                        className="input"
                        value={name}
                        onChange={(e) =>
                          setExternalNames((prev) => prev.map((n, idx) => (idx === i ? e.target.value : n)))
                        }
                        placeholder="e.g. Client contact name"
                      />
                      <button
                        type="button"
                        onClick={() => setExternalNames((prev) => prev.filter((_, idx) => idx !== i))}
                        className="text-evergreen-dark/30 hover:text-red-600"
                      >
                        <TrashIcon className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => setExternalNames((prev) => [...prev, ""])}
                    className="text-xs text-evergreen-dark/50 hover:text-evergreen-dark flex items-center gap-1"
                  >
                    <PlusIcon className="w-3.5 h-3.5" />
                    Add external attendee
                  </button>
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" className="btn-secondary" onClick={() => setOpen(false)} disabled={loading}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={loading}>
                  {loading ? "Saving…" : "Create meeting"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
