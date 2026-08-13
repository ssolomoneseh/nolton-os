import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/data/profile";
import { computeFinanceSummary } from "@/lib/data/finances";
import { formatDate, isDueWithinDays, isOverdue, todayISO } from "@/lib/dates";
import { StatCard, EmptyState, ProgressBar, Badge, priorityColor } from "@/components/ui";
import { MoneyList } from "@/components/MoneyList";
import { computePriority } from "@/lib/priority";
import type { Meeting, Project, Task } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const profile = await getCurrentProfile();
  const supabase = createClient();

  const [{ data: projects, error: projectsError }, { data: tasks, error: tasksError }, { data: meetings }] =
    await Promise.all([
      supabase.from("projects").select("*").order("created_at", { ascending: false }),
      supabase.from("tasks").select("*").order("due_date", { ascending: true, nullsFirst: false }),
      supabase
        .from("meetings")
        .select("*")
        .gte("date", todayISO())
        .order("date", { ascending: true })
        .limit(5),
    ]);

  if (projectsError || tasksError) {
    return (
      <EmptyState
        title="Couldn't load your dashboard"
        description={projectsError?.message || tasksError?.message}
      />
    );
  }

  const allProjects = (projects ?? []) as Project[];
  const allTasks = (tasks ?? []) as Task[];

  const isAdmin = profile.role === "admin";
  const myTasks = allTasks.filter((t) => t.assignee_id === profile.id);

  const openTasks = isAdmin
    ? allTasks.filter((t) => t.status !== "Done")
    : myTasks.filter((t) => t.status !== "Done");

  const dueSoonTasks = (isAdmin ? allTasks : myTasks).filter(
    (t) => t.status !== "Done" && (isDueWithinDays(t.due_date, 7) || isOverdue(t.due_date, t.status))
  );

  const activeProjects = allProjects.filter((p) => p.status === "Active");

  let financeStats: { outstanding: ReturnType<typeof computeFinanceSummary>["outstanding"]; net: ReturnType<typeof computeFinanceSummary>["net"] } | null = null;
  if (isAdmin) {
    const [{ data: invoices }, { data: expenses }] = await Promise.all([
      supabase.from("invoices").select("*"),
      supabase.from("expenses").select("*"),
    ]);
    const summary = computeFinanceSummary(invoices ?? [], expenses ?? []);
    financeStats = { outstanding: summary.outstanding, net: summary.net };
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-heading font-semibold text-evergreen-dark">
          {greeting()}, {profile.full_name.split(" ")[0] || "there"}.
        </h1>
        <p className="text-sm text-evergreen-dark/60 mt-1">
          {isAdmin
            ? "Here's where things stand across the firm."
            : "Here's what needs your attention."}
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Active projects" value={activeProjects.length} />
        <StatCard label="Open tasks" value={openTasks.length} />
        <StatCard
          label="Due within 7 days"
          value={dueSoonTasks.length}
          accent={dueSoonTasks.some((t) => isOverdue(t.due_date, t.status)) ? "red" : "gold"}
        />
        {isAdmin && financeStats && (
          <StatCard
            label="Outstanding invoices"
            value={<MoneyList totals={financeStats.outstanding} />}
            accent="gold"
          />
        )}
      </div>

      {isAdmin && financeStats && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="card p-5">
            <p className="text-xs font-medium uppercase tracking-wide text-evergreen-dark/50 mb-2">
              Net cash position (by currency)
            </p>
            <MoneyList totals={financeStats.net} />
          </div>
        </div>
      )}

      <section>
        <h2 className="text-lg font-heading font-semibold text-evergreen-dark mb-3">
          Attention this week
        </h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="card p-5">
            <p className="text-sm font-medium text-evergreen-dark mb-3">
              {isAdmin ? "Tasks due soon (all projects)" : "Your tasks due soon"}
            </p>
            {dueSoonTasks.length === 0 ? (
              <p className="text-sm text-evergreen-dark/50">Nothing due in the next 7 days. 🎉</p>
            ) : (
              <ul className="space-y-2">
                {dueSoonTasks.slice(0, 8).map((t) => (
                  <li key={t.id} className="flex items-center justify-between text-sm">
                    <span className="truncate pr-3">{t.title}</span>
                    <span className="flex items-center gap-2 shrink-0">
                      <Badge color={priorityColor(computePriority(t.due_date))}>{computePriority(t.due_date)}</Badge>
                      <span
                        className={
                          isOverdue(t.due_date, t.status)
                            ? "text-red-600 font-medium"
                            : "text-evergreen-dark/60"
                        }
                      >
                        {formatDate(t.due_date)}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="card p-5">
            <p className="text-sm font-medium text-evergreen-dark mb-3">Next meetings</p>
            {!meetings || meetings.length === 0 ? (
              <p className="text-sm text-evergreen-dark/50">No upcoming meetings scheduled.</p>
            ) : (
              <ul className="space-y-2">
                {(meetings as Meeting[]).map((m) => (
                  <li key={m.id} className="flex items-center justify-between text-sm">
                    <span className="truncate pr-3">{m.title}</span>
                    <span className="text-evergreen-dark/60 shrink-0">
                      {formatDate(m.date)}
                      {m.start_time ? ` · ${m.start_time.slice(0, 5)}` : ""}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      <section>
        <h2 className="text-lg font-heading font-semibold text-evergreen-dark mb-3">
          {isAdmin ? "Active engagements" : "Your engagements"}
        </h2>
        {activeProjects.length === 0 ? (
          <EmptyState
            title="No active projects yet"
            description={
              isAdmin
                ? "Create a project to get the team moving."
                : "You'll see engagements here once you're assigned to one."
            }
            action={
              isAdmin && (
                <Link href="/projects" className="btn-primary">
                  Go to Projects
                </Link>
              )
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeProjects.map((p) => {
              const projectTasks = allTasks.filter((t) => t.project_id === p.id);
              const done = projectTasks.filter((t) => t.status === "Done").length;
              const pct = projectTasks.length ? Math.round((done / projectTasks.length) * 100) : 0;
              return (
                <Link
                  key={p.id}
                  href={`/projects/${p.id}`}
                  className="card p-5 block hover:border-gold/40 transition"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-heading font-medium text-evergreen-dark truncate">
                        {p.name}
                      </p>
                      <p className="text-xs text-evergreen-dark/50 truncate">{p.client}</p>
                    </div>
                    <Badge color="green">{p.status}</Badge>
                  </div>
                  <div className="mt-4">
                    <div className="flex justify-between text-xs text-evergreen-dark/50 mb-1">
                      <span>
                        {done}/{projectTasks.length} tasks complete
                      </span>
                      <span>{pct}%</span>
                    </div>
                    <ProgressBar value={pct} />
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

function greeting() {
  const hour = new Date().getUTCHours() + 1; // WAT = UTC+1
  const h = hour % 24;
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}
