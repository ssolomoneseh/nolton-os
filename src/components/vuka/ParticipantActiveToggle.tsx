"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { setParticipantActive } from "@/lib/actions/vuka";

export function ParticipantActiveToggle({
  participantId,
  active,
}: {
  participantId: string;
  active: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function handleClick() {
    setBusy(true);
    await setParticipantActive(participantId, !active);
    setBusy(false);
    router.refresh();
  }

  return (
    <button
      onClick={handleClick}
      disabled={busy}
      className="text-xs text-evergreen-dark/50 hover:text-evergreen-dark underline disabled:opacity-50"
    >
      {active ? "Deactivate" : "Reactivate"}
    </button>
  );
}
