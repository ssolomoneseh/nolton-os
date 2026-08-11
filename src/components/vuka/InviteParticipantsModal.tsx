"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { bulkInviteParticipants } from "@/lib/actions/vuka";
import { XIcon, PlusIcon } from "@/components/icons";

export function InviteParticipantsModal() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ invited: number; failed: { email: string; error: string }[] } | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setResult(null);
    setLoading(true);

    const res = await bulkInviteParticipants(text);
    setLoading(false);

    if (res.error) {
      setError(res.error);
      return;
    }

    setResult({ invited: res.invited ?? 0, failed: res.failed ?? [] });
    setText("");
    router.refresh();
  }

  return (
    <>
      <button onClick={() => setOpen(true)} className="btn-gold">
        <PlusIcon className="w-4 h-4" />
        Invite participants
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-evergreen-dark/40 backdrop-blur-sm px-4">
          <div className="card w-full max-w-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-heading font-semibold text-evergreen-dark">Invite participants</h3>
              <button
                onClick={() => {
                  setOpen(false);
                  setResult(null);
                  setError(null);
                }}
                className="text-evergreen-dark/40 hover:text-evergreen-dark"
              >
                <XIcon className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2">{error}</div>
              )}
              {result && (
                <div className="rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm px-3 py-2 space-y-1">
                  <p>Invited {result.invited} participant{result.invited !== 1 ? "s" : ""}.</p>
                  {result.failed.length > 0 && (
                    <ul className="text-xs">
                      {result.failed.map((f) => (
                        <li key={f.email}>
                          {f.email}: {f.error}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
              <div>
                <label className="label">One person per line</label>
                <textarea
                  className="input font-mono text-xs"
                  rows={8}
                  placeholder={"Jane Doe, jane@example.com\nKwame Mensah, kwame@example.com"}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                />
                <p className="text-xs text-evergreen-dark/40 mt-1">
                  "Full name, email" or just an email per line. Each person gets an email with a link to set their
                  password.
                </p>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" className="btn-secondary" onClick={() => setOpen(false)} disabled={loading}>
                  Close
                </button>
                <button type="submit" className="btn-primary" disabled={loading || !text.trim()}>
                  {loading ? "Sending…" : "Send invites"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
