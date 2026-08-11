"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { manualMarkAttendance } from "@/lib/actions/vuka";
import type { VukaParticipant } from "@/lib/types";

export function AttendanceChecklist({
  sessionId,
  participants,
  attendedIds,
}: {
  sessionId: string;
  participants: VukaParticipant[];
  attendedIds: Set<string>;
}) {
  const router = useRouter();
  const [pending, setPending] = useState<string | null>(null);

  async function toggle(participantId: string, present: boolean) {
    setPending(participantId);
    await manualMarkAttendance(sessionId, participantId, present);
    setPending(null);
    router.refresh();
  }

  return (
    <div className="card divide-y divide-evergreen/5">
      {participants.map((p) => {
        const present = attendedIds.has(p.id);
        return (
          <label key={p.id} className="flex items-center justify-between px-5 py-2.5 cursor-pointer">
            <span className="text-sm text-evergreen-dark">{p.full_name}</span>
            <input
              type="checkbox"
              checked={present}
              disabled={pending === p.id}
              onChange={(e) => toggle(p.id, e.target.checked)}
            />
          </label>
        );
      })}
    </div>
  );
}
