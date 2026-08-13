"use client";

import { useRouter } from "next/navigation";
import { deleteTask } from "@/lib/actions/tasks";
import { TaskStatusButton } from "@/components/projects/TaskStatusButton";
import { TaskFormModal } from "@/components/projects/TaskFormModal";
import { ConfirmModal } from "@/components/ConfirmModal";
import { Badge, priorityColor } from "@/components/ui";
import { formatDate, isOverdue } from "@/lib/dates";
import { computePriority } from "@/lib/priority";
import { TrashIcon, PlusIcon } from "@/components/icons";
import type { Profile, Task } from "@/lib/types";

export function TaskList({
  tasks,
  team,
  projectId,
  isAdmin,
  profileMap,
}: {
  tasks: Task[];
  team: Profile[];
  projectId: string;
  isAdmin: boolean;
  profileMap: Map<string, Profile>;
}) {
  const router = useRouter();

  const groups = new Map<string, Task[]>();
  for (const t of tasks) {
    const key = t.workstream || "General";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(t);
  }

  async function handleDelete(taskId: string) {
    await deleteTask(taskId, projectId);
    router.refresh();
  }

  return (
    <div className="space-y-4">
      {Array.from(groups.entries()).map(([workstream, groupTasks]) => (
        <details key={workstream} open className="card overflow-hidden">
          <summary className="cursor-pointer select-none px-5 py-3 font-heading font-medium text-evergreen-dark bg-evergreen/[0.03] flex items-center justify-between">
            <span>
              {workstream}
              <span className="ml-2 text-xs font-normal text-evergreen-dark/40">
                {groupTasks.length} task{groupTasks.length !== 1 ? "s" : ""}
              </span>
            </span>
          </summary>
          <div className="divide-y divide-evergreen/5">
            {groupTasks.map((t) => {
              const assignee = t.assignee_id ? profileMap.get(t.assignee_id) : null;
              return (
                <div key={t.id} className="px-5 py-3 flex items-center gap-3 flex-wrap">
                  <TaskStatusButton taskId={t.id} projectId={projectId} status={t.status} />
                  <div className="min-w-0 flex-1">
                    <TaskFormModal
                      projectId={projectId}
                      team={team}
                      task={t}
                      trigger={(open) => (
                        <button onClick={open} className="text-left group">
                          <p className="text-sm font-medium text-evergreen-dark group-hover:text-gold-dark truncate">
                            {t.title}
                            {t.is_deliverable && (
                              <span className="ml-2 text-[10px] uppercase tracking-wide text-gold-dark/80 align-middle">
                                Deliverable
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-evergreen-dark/40 truncate">
                            {assignee ? assignee.full_name : "Unassigned"}
                          </p>
                        </button>
                      )}
                    />
                  </div>
                  <Badge color={priorityColor(computePriority(t.due_date))}>{computePriority(t.due_date)}</Badge>
                  <span
                    className={`text-xs w-20 text-right ${
                      isOverdue(t.due_date, t.status) ? "text-red-600 font-medium" : "text-evergreen-dark/50"
                    }`}
                  >
                    {formatDate(t.due_date)}
                  </span>
                  {isAdmin && (
                    <ConfirmModal
                      title="Delete this task?"
                      description={`"${t.title}" will be permanently removed.`}
                      confirmLabel="Delete task"
                      onConfirm={() => handleDelete(t.id)}
                      trigger={(open) => (
                        <button onClick={open} className="text-evergreen-dark/30 hover:text-red-600">
                          <TrashIcon className="w-4 h-4" />
                        </button>
                      )}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </details>
      ))}

      <TaskFormModal
        projectId={projectId}
        team={team}
        trigger={(open) => (
          <button onClick={open} className="btn-secondary">
            <PlusIcon className="w-4 h-4" />
            Add task
          </button>
        )}
      />
    </div>
  );
}
