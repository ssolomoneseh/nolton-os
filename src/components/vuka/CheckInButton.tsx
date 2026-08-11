"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { selfCheckIn } from "@/lib/actions/vuka";

export function CheckInButton({ sessionId }: { sessionId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    setBusy(true);
    setError(null);
    const result = await selfCheckIn(sessionId);
    setBusy(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    router.refresh();
  }

  return (
    <div>
      <button onClick={handleClick} disabled={busy} className="btn-gold">
        {busy ? "Checking in…" : "I'm here — check in"}
      </button>
      {error && <p className="text-xs text-red-600 mt-2">{error}</p>}
    </div>
  );
}
