"use client";

import { useRouter } from "next/navigation";
import { deleteModule, deleteAssignment } from "@/lib/actions/vuka";
import { ConfirmModal } from "@/components/ConfirmModal";
import { TrashIcon } from "@/components/icons";

export function DeleteVukaItemButton({
  kind,
  id,
  title,
}: {
  kind: "module" | "assignment";
  id: string;
  title: string;
}) {
  const router = useRouter();
  const description =
    kind === "module"
      ? `"${title}" and every assignment in it will be removed.`
      : `"${title}" and its submissions will be removed.`;

  return (
    <ConfirmModal
      title={`Delete this ${kind}?`}
      description={description}
      confirmLabel="Delete"
      onConfirm={async () => {
        if (kind === "module") await deleteModule(id);
        else await deleteAssignment(id);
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
