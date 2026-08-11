"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createSession, updateSession } from "@/lib/actions/vuka";
import { XIcon, PlusIcon } from "@/components/icons";
import type { VukaSession } from "@/lib/types";

export function SessionFormModal({ session }: { session?: VukaSession }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState(session?.title ?? "");
  const [date, setDate] = useState(session?.session_date ?? "");
  const [time, setTime] = useState(session?.start_time?.slice(0, 5) ?? "");
  const [zoomId, setZoomId] = useState(session?.zoom_meeting_id ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const input = {
      title: title.trim(),
      session_date: date,
      start_time: time || null,
      zoom_meeting_id: zoomId.trim() || null,
    };

    const result = session ? await updateSession(session.id, input) : await createSession(input);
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
      <button onClick={() => setOpen(true)} className={session ? "btn-secondary !py-1 !px-3 text-xs" : "btn-gold"}>
        {session ? (
          "Edit"
        ) : (
          <>
            <PlusIcon className="w-4 h-4" />
            New session
          </>
        )}
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-evergreen-dark/40 backdrop-blur-sm px-4">
          <div className="card w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-heading font-semibold text-evergreen-dark">
                {session ? "Edit session" : "New class session"}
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
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Date</label>
                  <input type="date" required className="input" value={date} onChange={(e) => setDate(e.target.value)} />
                </div>
                <div>
                  <label className="label">Start time</label>
                  <input type="time" className="input" value={time} onChange={(e) => setTime(e.target.value)} />
                </div>
              </div>
              <div>
                <label className="label">Zoom meeting ID (optional)</label>
                <input
                  className="input"
                  value={zoomId}
                  onChange={(e) => setZoomId(e.target.value)}
                  placeholder="e.g. 812 3456 7890"
                />
                <p className="text-xs text-evergreen-dark/40 mt-1">
                  Set this to sync attendance automatically from Zoom's participant report after class.
                </p>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" className="btn-secondary" onClick={() => setOpen(false)} disabled={loading}>
                  Close
                </button>
                <button type="submit" className="btn-primary" disabled={loading}>
                  {loading ? "Saving…" : session ? "Save changes" : "Create session"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
