"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { cycleTaskStatus } from "@/lib/actions/tasks";
import { Badge, statusColor } from "@/components/ui";
import type { TaskStatus } from "@/lib/types";

export function TaskStatusButton({
  taskId,
  projectId,
  status,
}: {
  taskId: string;
  projectId: string;
  status: TaskStatus;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function handleClick() {
    startTransition(async () => {
      await cycleTaskStatus(taskId, projectId, status);
      router.refresh();
    });
  }

  return (
    <button
      onClick={handleClick}
      disabled={pending}
      title="Click to advance status"
      className="disabled:opacity-50"
    >
      <Badge color={statusColor(status)}>{pending ? "Updating…" : status}</Badge>
    </button>
  );
}
