import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/data/profile";
import { EmptyState, ErrorState, ProgressBar, Badge, projectStatusColor } from "@/components/ui";
import { ProjectFormModal } from "@/components/projects/ProjectFormModal";
import { PlusIcon } from "@/components/icons";
import type { Profile, Project, Task } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const profile = await getCurrentProfile();
  const supabase = createClient();

  const [{ data: projects, error }, { data: tasks }, { data: team }] = await Promise.all([
    supabase.from("projects").select("*").order("created_at", { ascending: false }),
    supabase.from("tasks").select("id, project_id, status"),
    supabase.from("profiles").select("*").eq("active", true).order("full_name"),
  ]);

  if (error) return <ErrorState message={error.message} />;

  const allProjects = (projects ?? []) as Project[];
  const allTasks = (tasks ?? []) as Pick<Task, "id" | "project_id" | "status">[];
  const isAdmin = profile.role === "admin";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-heading font-semibold text-evergreen-dark">Projects</h1>
          <p className="text-sm text-evergreen-dark/60 mt-1">
            {isAdmin ? "All engagements across the firm." : "Engagements you're part of."}
          </p>
        </div>
        <div className="flex gap-3">
          <Link href="/projects/my-tasks" className="btn-secondary">
            My tasks
          </Link>
          {isAdmin && (
            <ProjectFormModal
              team={(team ?? []) as Profile[]}
              trigger={(open) => (
                <button onClick={open} className="btn-gold">
                  <PlusIcon className="w-4 h-4" />
                  New project
                </button>
              )}
            />
          )}
        </div>
      </div>

      {allProjects.length === 0 ? (
        <EmptyState
          title="No projects yet"
          description={
            isAdmin
              ? "Create your first engagement to start assigning tasks."
              : "You haven't been assigned to a project yet. Check back soon."
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {allProjects.map((p) => {
            const projectTasks = allTasks.filter((t) => t.project_id === p.id);
            const done = projectTasks.filter((t) => t.status === "Done").length;
            const pct = projectTasks.length ? Math.round((done / projectTasks.length) * 100) : 0;
            return (
              <Link key={p.id} href={`/projects/${p.id}`} className="card p-5 block hover:border-gold/40 transition">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-heading font-medium text-evergreen-dark truncate">{p.name}</p>
                    <p className="text-xs text-evergreen-dark/50 truncate">{p.client}</p>
                  </div>
                  <Badge color={projectStatusColor(p.status)}>{p.status}</Badge>
                </div>
                <div className="mt-4">
                  <div className="flex justify-between text-xs text-evergreen-dark/50 mb-1">
                    <span>{done}/{projectTasks.length} tasks complete</span>
                    <span>{pct}%</span>
                  </div>
                  <ProgressBar value={pct} />
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
