import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/data/profile";
import { ErrorState, EmptyState } from "@/components/ui";
import { GoalFormModal } from "@/components/goals/GoalFormModal";
import { GoalCard } from "@/components/goals/GoalCard";
import { PlusIcon } from "@/components/icons";
import type { Goal, Profile } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function GoalsPage() {
  const profile = await getCurrentProfile();
  const supabase = createClient();
  const isAdmin = profile.role === "admin";

  const [{ data: goals, error }, { data: team }] = await Promise.all([
    supabase.from("goals").select("*").order("quarter", { ascending: false }),
    supabase.from("profiles").select("*").eq("active", true).order("full_name"),
  ]);

  if (error) return <ErrorState message={error.message} />;

  const allGoals = (goals ?? []) as Goal[];
  const teamList = (team ?? []) as Profile[];
  const profileMap = new Map(teamList.map((p) => [p.id, p]));

  const byQuarter = new Map<string, Goal[]>();
  for (const g of allGoals) {
    if (!byQuarter.has(g.quarter)) byQuarter.set(g.quarter, []);
    byQuarter.get(g.quarter)!.push(g);
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-heading font-semibold text-evergreen-dark">Goals & KPIs</h1>
          <p className="text-sm text-evergreen-dark/60 mt-1">
            Firm-wide targets, grouped by quarter. Owners and admins can update progress.
          </p>
        </div>
        {isAdmin && (
          <GoalFormModal
            team={teamList}
            trigger={(open) => (
              <button onClick={open} className="btn-gold">
                <PlusIcon className="w-4 h-4" />
                New goal
              </button>
            )}
          />
        )}
      </div>

      {allGoals.length === 0 ? (
        <EmptyState title="No goals set yet" description="Admins can add quarterly targets here." />
      ) : (
        Array.from(byQuarter.entries()).map(([quarter, quarterGoals]) => (
          <section key={quarter}>
            <h2 className="text-lg font-heading font-semibold text-evergreen-dark mb-3">{quarter}</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {quarterGoals.map((g) => (
                <GoalCard
                  key={g.id}
                  goal={g}
                  owner={g.owner_id ? profileMap.get(g.owner_id) ?? null : null}
                  canEdit={isAdmin || g.owner_id === profile.id}
                  isAdmin={isAdmin}
                />
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
}
