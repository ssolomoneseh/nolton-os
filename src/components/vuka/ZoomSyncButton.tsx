"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { syncZoomAttendance } from "@/lib/actions/vuka";

export function ZoomSyncButton({ sessionId }: { sessionId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ matched: number; unmatched: string[] } | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    setBusy(true);
    setError(null);
    setResult(null);

    const res = await syncZoomAttendance(sessionId);
    setBusy(false);

    if (res.error) {
      setError(res.error);
      return;
    }

    setResult({ matched: res.matched ?? 0, unmatched: res.unmatched ?? [] });
    router.refresh();
  }

  return (
    <div>
      <button onClick={handleClick} disabled={busy} className="btn-secondary">
        {busy ? "Syncing with Zoom…" : "Sync attendance from Zoom"}
      </button>
      {error && <p className="text-xs text-red-600 mt-2">{error}</p>}
      {result && (
        <div className="text-xs text-evergreen-dark/60 mt-2">
          <p>Matched {result.matched} participant{result.matched !== 1 ? "s" : ""}.</p>
          {result.unmatched.length > 0 && (
            <p className="text-amber-600 mt-1">
              Zoom attendees with no matching participant email: {result.unmatched.join(", ")}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
