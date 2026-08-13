import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/data/profile";
import { computeMemberReliability } from "@/lib/data/reliability";
import { ErrorState, EmptyState, Badge } from "@/components/ui";
import { InviteModal } from "@/components/team/InviteModal";
import { AdminMemberControls } from "@/components/team/AdminMemberControls";
import { DepartmentManagerModal } from "@/components/team/DepartmentManagerModal";
import type { Department, Profile, Project, Task } from "@/lib/types";

export const dynamic = "force-dynamic";

const UNASSIGNED = "Unassigned";

export default async function TeamPage() {
  const profile = await getCurrentProfile();
  const supabase = createClient();
  const isAdmin = profile.role === "admin";

  const [{ data: members, error }, { data: projects }, { data: tasks }, { data: departments }] =
    await Promise.all([
      supabase.from("profiles").select("*").order("active", { ascending: false }).order("full_name"),
      supabase.from("projects").select("id, status, lead_id"),
      supabase.from("tasks").select("id, assignee_id, status, due_date, completed_at"),
      supabase.from("departments").select("*").order("name"),
    ]);

  if (error) return <ErrorState message={error.message} />;

  const allMembers = (members ?? []) as Profile[];
  const allProjects = (projects ?? []) as Pick<Project, "id" | "status" | "lead_id">[];
  const allTasks = (tasks ?? []) as Pick<Task, "id" | "assignee_id" | "status" | "due_date" | "completed_at">[];
  const allDepartments = (departments ?? []) as Department[];
  const departmentMap = new Map(allDepartments.map((d) => [d.id, d.name]));

  const groups = new Map<string, Profile[]>();
  for (const m of allMembers) {
    const key = (m.department_id && departmentMap.get(m.department_id)) || UNASSIGNED;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(m);
  }
  const orderedGroupNames = [
    ...allDepartments.map((d) => d.name).filter((n) => groups.has(n)),
    ...(groups.has(UNASSIGNED) ? [UNASSIGNED] : []),
  ];

  function renderMemberCard(m: Profile) {
    const openTasks = allTasks.filter((t) => t.assignee_id === m.id && t.status !== "Done").length;
    const activeLed = allProjects.filter((p) => p.lead_id === m.id && p.status === "Active").length;
    const reliability = isAdmin ? computeMemberReliability(allTasks, m.id) : null;
    return (
      <div key={m.id} className={`card p-5 ${!m.active ? "opacity-60" : ""}`}>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="font-heading font-medium text-evergreen-dark truncate">{m.full_name}</p>
            <p className="text-xs text-evergreen-dark/50 truncate">{m.title || "Team member"}</p>
          </div>
          <div className="flex flex-col items-end gap-1 shrink-0">
            {m.role === "admin" && <Badge color="gold">Admin</Badge>}
            {!m.active && <Badge color="red">Inactive</Badge>}
          </div>
        </div>
        <p className="text-xs text-evergreen-dark/50 mt-2 truncate">{m.email}</p>
        {m.focus_areas && m.focus_areas.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-2">
            {m.focus_areas.map((f) => (
              <span key={f} className="badge bg-evergreen/8 text-evergreen-dark">{f}</span>
            ))}
          </div>
        )}
        <div className="flex gap-4 mt-3 text-xs text-evergreen-dark/60">
          <span>{openTasks} open task{openTasks !== 1 ? "s" : ""}</span>
          <span>{activeLed} active project{activeLed !== 1 ? "s" : ""} led</span>
        </div>
        {reliability && (
          <div className="flex items-center gap-2 mt-2">
            {reliability.overdueCount > 0 ? (
              <Badge color="red">{reliability.overdueCount} overdue</Badge>
            ) : (
              <Badge color="green">No overdue tasks</Badge>
            )}
            {reliability.onTimeRate != null && (
              <span className="text-xs text-evergreen-dark/50">
                {reliability.onTimeRate}% on-time ({reliability.onTimeCount}/{reliability.onTimeCount + reliability.lateCount})
              </span>
            )}
          </div>
        )}
        {isAdmin && <AdminMemberControls member={m} isSelf={m.id === profile.id} departments={allDepartments} />}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-heading font-semibold text-evergreen-dark">Team</h1>
          <p className="text-sm text-evergreen-dark/60 mt-1">Everyone at Nolton Africa, by department.</p>
          {isAdmin && (
            <div className="mt-1">
              <DepartmentManagerModal departments={allDepartments} />
            </div>
          )}
        </div>
        {isAdmin && <InviteModal />}
      </div>

      {allMembers.length === 0 ? (
        <EmptyState title="No team members yet" />
      ) : (
        orderedGroupNames.map((groupName) => (
          <section key={groupName}>
            <h2 className="text-sm font-heading font-semibold text-evergreen-dark/70 uppercase tracking-wide mb-3">
              {groupName}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {groups.get(groupName)!.map(renderMemberCard)}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
