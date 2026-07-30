"use client";

import { useRouter } from "next/navigation";
import { deleteMeeting } from "@/lib/actions/meetings";
import { ConfirmModal } from "@/components/ConfirmModal";
import { TrashIcon } from "@/components/icons";

export function DeleteMeetingButton({ meetingId, title }: { meetingId: string; title: string }) {
  const router = useRouter();
  return (
    <ConfirmModal
      title="Delete this meeting?"
      description={`"${title}" will be removed from the calendar for everyone.`}
      confirmLabel="Delete"
      onConfirm={async () => {
        await deleteMeeting(meetingId);
        router.refresh();
      }}
      trigger={(open) => (
        <button onClick={open} className="text-evergreen-dark/30 hover:text-red-600 shrink-0">
          <TrashIcon className="w-3.5 h-3.5" />
        </button>
      )}
    />
  );
}
