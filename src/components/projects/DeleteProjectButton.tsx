"use client";

import { useRouter } from "next/navigation";
import { deleteProject } from "@/lib/actions/projects";
import { ConfirmModal } from "@/components/ConfirmModal";

export function DeleteProjectButton({ projectId }: { projectId: string }) {
  const router = useRouter();

  return (
    <ConfirmModal
      title="Delete this project?"
      description="This permanently deletes the project, its tasks, members, and workplan import history. This cannot be undone."
      confirmLabel="Delete project"
      onConfirm={async () => {
        await deleteProject(projectId);
        router.push("/projects");
        router.refresh();
      }}
      trigger={(open) => (
        <button onClick={open} className="btn-danger">
          Delete
        </button>
      )}
    />
  );
}
