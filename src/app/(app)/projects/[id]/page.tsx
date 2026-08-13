import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/data/profile";
import { ErrorState, ProgressBar, Badge, projectStatusColor } from "@/components/ui";
import { ProjectFormModal } from "@/components/projects/ProjectFormModal";
import { TaskList } from "@/components/projects/TaskList";
import { DeleteProjectButton } from "@/components/projects/DeleteProjectButton";
import { formatDate } from "@/lib/dates";
import { formatCurrency } from "@/lib/currency";
import { UploadIcon } from "@/components/icons";
import type { Department, Profile, Project, ProjectFinancials, Task, WorkplanImport } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function ProjectDetailPage({ params }: { params: { id: string } }) {
  const profile = await getCurrentProfile();
  const supabase = createClient();
  const isAdmin = profile.role === "admin";

  const [
    { data: project, error: projectError },
    { data: tasks },
    { data: members },
    { data: team },
    { data: departments },
  ] = await Promise.all([
    supabase.from("projects").select("*").eq("id", params.id).single(),
    supabase.from("tasks").select("*").eq("project_id", params.id).order("created_at"),
    supabase.from("project_members").select("user_id").eq("project_id", params.id),
    supabase.from("profiles").select("*").eq("active", true).order("full_name"),
    supabase.from("departments").select("*").order("name"),
  ]);

  if (projectError || !project) {
    if (projectError?.code === "PGRST116") notFound();
    return <ErrorState message={projectError?.message ?? "Project not found."} />;
  }

  const teamList = (team ?? []) as Profile[];
  const profileMap = new Map(teamList.map((p) => [p.id, p]));
  const allTasks = (tasks ?? []) as Task[];
  const memberIds = (members ?? []).map((m) => m.user_id as string);
  const allDepartments = (departments ?? []) as Department[];
  const departmentName = (project as Project).department_id
    ? allDepartments.find((d) => d.id === (project as Project).department_id)?.name
    : null;

  let financials: ProjectFinancials | null = null;
  let imports: WorkplanImport[] = [];
  if (isAdmin) {
    const [{ data: fin }, { data: imp }] = await Promise.all([
      supabase.from("project_financials").select("*").eq("project_id", params.id).maybeSingle(),
      supabase.from("workplan_imports").select("*").eq("project_id", params.id).order("uploaded_at", { ascending: false }),
    ]);
    financials = (fin as ProjectFinancials) ?? null;
    imports = (imp ?? []) as WorkplanImport[];
  }

  const lead = (project as Project).lead_id ? profileMap.get((project as Project).lead_id!) : null;
  const isLead = (project as Project).lead_id === profile.id;
  const done = allTasks.filter((t) => t.status === "Done").length;
  const pct = allTasks.length ? Math.round((done / allTasks.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <div>
        <Link href="/projects" className="text-xs text-evergreen-dark/50 hover:text-evergreen-dark">
          ← All projects
        </Link>
      </div>

      <div className="card p-6">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-2xl font-heading font-semibold text-evergreen-dark">
                {(project as Project).name}
              </h1>
              <Badge color={projectStatusColor((project as Project).status)}>
                {(project as Project).status}
              </Badge>
            </div>
            <p className="text-sm text-evergreen-dark/60 mt-1">{(project as Project).client}</p>
          </div>
          {isAdmin && (
            <div className="flex gap-2">
              <ProjectFormModal
                team={teamList}
                departments={allDepartments}
                project={project as Project}
                financials={financials}
                currentMemberIds={memberIds}
                triggerLabel="Edit project"
                triggerVariant="secondary"
              />
              <DeleteProjectButton projectId={(project as Project).id} />
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 text-sm">
          <div>
            <p className="text-xs text-evergreen-dark/40 uppercase tracking-wide">Department</p>
            <p className="mt-1 text-evergreen-dark">{departmentName ?? "—"}</p>
          </div>
          <div>
            <p className="text-xs text-evergreen-dark/40 uppercase tracking-wide">Lead</p>
            <p className="mt-1 text-evergreen-dark">{lead?.full_name ?? "—"}</p>
          </div>
          <div>
            <p className="text-xs text-evergreen-dark/40 uppercase tracking-wide">Timeline</p>
            <p className="mt-1 text-evergreen-dark">
              {formatDate((project as Project).start_date)} – {formatDate((project as Project).end_date)}
            </p>
          </div>
          <div>
            <p className="text-xs text-evergreen-dark/40 uppercase tracking-wide">Members</p>
            <p className="mt-1 text-evergreen-dark">{memberIds.length}</p>
          </div>
          {isAdmin && (
            <div>
              <p className="text-xs text-evergreen-dark/40 uppercase tracking-wide">Contract value</p>
              <p className="mt-1 text-evergreen-dark">
                {financials?.contract_value != null && financials.currency
                  ? formatCurrency(financials.contract_value, financials.currency)
                  : "—"}
              </p>
            </div>
          )}
        </div>

        {(project as Project).description && (
          <p className="text-sm text-evergreen-dark/70 mt-4 whitespace-pre-wrap">
            {(project as Project).description}
          </p>
        )}

        <div className="mt-5">
          <div className="flex justify-between text-xs text-evergreen-dark/50 mb-1">
            <span>{done}/{allTasks.length} tasks complete</span>
            <span>{pct}%</span>
          </div>
          <ProgressBar value={pct} />
        </div>

        <div className="flex flex-wrap gap-1.5 mt-4">
          {memberIds.map((id) => {
            const m = profileMap.get(id);
            if (!m) return null;
            return (
              <span key={id} className="badge bg-evergreen/8 text-evergreen-dark">
                {m.full_name}
              </span>
            );
          })}
        </div>
      </div>

      {(isAdmin || isLead) && (
        <div className="card p-5 flex items-center justify-between flex-wrap gap-3">
          <div>
            <p className="text-sm font-medium text-evergreen-dark">Workplan upload</p>
            <p className="text-xs text-evergreen-dark/50 mt-0.5">
              Upload a Word, Excel, CSV, or PDF workplan and turn it into tasks automatically.
            </p>
          </div>
          <Link href={`/projects/${(project as Project).id}/workplan`} className="btn-gold">
            <UploadIcon className="w-4 h-4" />
            Upload workplan
          </Link>
        </div>
      )}

      {isAdmin && imports.length > 0 && (
        <div className="card p-5">
          <p className="text-sm font-medium text-evergreen-dark mb-3">Import history</p>
          <ul className="text-xs text-evergreen-dark/60 space-y-1">
            {imports.map((i) => (
              <li key={i.id}>
                {i.file_name} — {formatDate(i.uploaded_at)} by {profileMap.get(i.uploaded_by)?.full_name ?? "—"} (
                {i.mode === "add" ? "added new activities" : "replaced unstarted tasks"})
              </li>
            ))}
          </ul>
        </div>
      )}

      <div>
        <h2 className="text-lg font-heading font-semibold text-evergreen-dark mb-3">Tasks</h2>
        {allTasks.length === 0 && (
          <p className="text-sm text-evergreen-dark/60 mb-3">
            No tasks yet. Add one manually below, or upload a workplan to generate them automatically.
          </p>
        )}
        <TaskList tasks={allTasks} team={teamList} projectId={(project as Project).id} isAdmin={isAdmin} profileMap={profileMap} />
      </div>
    </div>
  );
}
