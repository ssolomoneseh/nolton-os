"use client";

import { useRouter } from "next/navigation";
import { deleteSession } from "@/lib/actions/vuka";
import { ConfirmModal } from "@/components/ConfirmModal";
import { TrashIcon } from "@/components/icons";

export function DeleteSessionButton({ sessionId, title }: { sessionId: string; title: string }) {
  const router = useRouter();
  return (
    <ConfirmModal
      title="Delete this session?"
      description={`"${title}" and its attendance records will be removed.`}
      confirmLabel="Delete"
      onConfirm={async () => {
        await deleteSession(sessionId);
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
