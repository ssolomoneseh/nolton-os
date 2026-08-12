"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { cycleTaskStatus, toggleTaskDone } from "@/lib/actions/tasks";
import { Badge, statusColor } from "@/components/ui";
import { CheckIcon } from "@/components/icons";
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
  const done = status === "Done";

  function handleToggleDone() {
    startTransition(async () => {
      await toggleTaskDone(taskId, projectId, status);
      router.refresh();
    });
  }

  function handleCycle() {
    startTransition(async () => {
      await cycleTaskStatus(taskId, projectId, status);
      router.refresh();
    });
  }

  return (
    <div className="flex items-center gap-2">
      <button
        onClick={handleToggleDone}
        disabled={pending}
        title={done ? "Tick to mark as not done" : "Tick to mark done"}
        className={`w-5 h-5 shrink-0 rounded border flex items-center justify-center transition disabled:opacity-50 ${
          done
            ? "bg-emerald-500 border-emerald-500"
            : "border-evergreen/30 bg-white hover:border-evergreen/60"
        }`}
      >
        {done && <CheckIcon className="w-3.5 h-3.5 text-white" />}
      </button>
      {done ? (
        <Badge color="green">Done</Badge>
      ) : (
        <button onClick={handleCycle} disabled={pending} title="Click to switch between To Do / In Progress">
          <Badge color={statusColor(status)}>{pending ? "Updating…" : status}</Badge>
        </button>
      )}
    </div>
  );
}
