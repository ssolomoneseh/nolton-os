import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/data/profile";
import { EmptyState, ErrorState, Badge, priorityColor, statusColor } from "@/components/ui";
import { TaskStatusButton } from "@/components/projects/TaskStatusButton";
import { computePriority } from "@/lib/priority";
import { formatDate, isOverdue } from "@/lib/dates";
import type { Project, Task } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function TasksPage() {
  const profile = await getCurrentProfile();
  const supabase = createClient();

  const [{ data: tasks, error }, { data: projects }] = await Promise.all([
    supabase
      .from("tasks")
      .select("*")
      .eq("assignee_id", profile.id)
      .order("due_date", { ascending: true, nullsFirst: false }),
    supabase.from("projects").select("id, name"),
  ]);

  if (error) return <ErrorState message={error.message} />;

  const myTasks = (tasks ?? []) as Task[];
  const projectMap = new Map(((projects ?? []) as Pick<Project, "id" | "name">[]).map((p) => [p.id, p.name]));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-heading font-semibold text-evergreen-dark">Tasks</h1>
        <p className="text-sm text-evergreen-dark/60 mt-1">
          Everything assigned to you, across all your projects, sorted by due date. Tick a task done here or
          from inside its project — either way updates the other.
        </p>
      </div>

      {myTasks.length === 0 ? (
        <EmptyState title="Nothing assigned to you yet" description="Tasks assigned to you will show up here." />
      ) : (
        <div className="card divide-y divide-evergreen/5">
          {myTasks.map((t) => (
            <div key={t.id} className="px-5 py-3 flex items-center gap-3 flex-wrap">
              <TaskStatusButton taskId={t.id} projectId={t.project_id} status={t.status} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-evergreen-dark truncate">{t.title}</p>
                <Link
                  href={`/projects/${t.project_id}`}
                  className="text-xs text-evergreen-dark/40 hover:text-gold-dark truncate"
                >
                  {projectMap.get(t.project_id) ?? "Project"}
                </Link>
              </div>
              <Badge color={priorityColor(computePriority(t.due_date))}>{computePriority(t.due_date)}</Badge>
              <Badge color={statusColor(t.status)}>{t.status}</Badge>
              <span
                className={`text-xs w-20 text-right ${
                  isOverdue(t.due_date, t.status) ? "text-red-600 font-medium" : "text-evergreen-dark/50"
                }`}
              >
                {formatDate(t.due_date)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
