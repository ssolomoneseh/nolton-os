import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/data/profile";
import { EmptyState, ErrorState, ProgressBar, Badge, projectStatusColor } from "@/components/ui";
import { ProjectFormModal } from "@/components/projects/ProjectFormModal";
import type { Department, Profile, Project, Task } from "@/lib/types";

export const dynamic = "force-dynamic";

const UNASSIGNED = "Unassigned";

export default async function ProjectsPage() {
  const profile = await getCurrentProfile();
  const supabase = createClient();

  const [{ data: projects, error }, { data: tasks }, { data: team }, { data: departments }] = await Promise.all([
    supabase.from("projects").select("*").order("created_at", { ascending: false }),
    supabase.from("tasks").select("id, project_id, status"),
    supabase.from("profiles").select("*").eq("active", true).order("full_name"),
    supabase.from("departments").select("*").order("name"),
  ]);

  if (error) return <ErrorState message={error.message} />;

  const allProjects = (projects ?? []) as Project[];
  const allTasks = (tasks ?? []) as Pick<Task, "id" | "project_id" | "status">[];
  const allDepartments = (departments ?? []) as Department[];
  const departmentMap = new Map(allDepartments.map((d) => [d.id, d.name]));
  const isAdmin = profile.role === "admin";

  const groups = new Map<string, Project[]>();
  for (const p of allProjects) {
    const key = (p.department_id && departmentMap.get(p.department_id)) || UNASSIGNED;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(p);
  }
  const orderedGroupNames = [
    ...allDepartments.map((d) => d.name).filter((n) => groups.has(n)),
    ...(groups.has(UNASSIGNED) ? [UNASSIGNED] : []),
  ];

  function renderProjectCard(p: Project) {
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
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-heading font-semibold text-evergreen-dark">Projects</h1>
          <p className="text-sm text-evergreen-dark/60 mt-1">
            {isAdmin ? "All engagements across the firm, by department." : "Engagements you're part of."}
          </p>
        </div>
        {isAdmin && (
          <ProjectFormModal team={(team ?? []) as Profile[]} departments={allDepartments} triggerLabel="New project" />
        )}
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
        orderedGroupNames.map((groupName) => (
          <section key={groupName}>
            <h2 className="text-sm font-heading font-semibold text-evergreen-dark/70 uppercase tracking-wide mb-3">
              {groupName}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {groups.get(groupName)!.map(renderProjectCard)}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
