import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getCurrentParticipant } from "@/lib/data/vuka";
import { EmptyState, ProgressBar, Badge } from "@/components/ui";
import { AssignmentCard } from "@/components/vuka/AssignmentCard";
import type { VukaAssignment, VukaModule, VukaSubmission } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function VukaModulesPage() {
  const participant = await getCurrentParticipant();
  const supabase = createClient();

  const [{ data: modules }, { data: assignments }, { data: submissions }] = await Promise.all([
    supabase.from("vuka_modules").select("*").order("order_index"),
    supabase.from("vuka_assignments").select("*").order("due_at"),
    supabase.from("vuka_submissions").select("*").eq("participant_id", participant.id),
  ]);

  const allModules = (modules ?? []) as VukaModule[];
  const allAssignments = (assignments ?? []) as VukaAssignment[];
  const submittedByAssignment = new Map(
    ((submissions ?? []) as VukaSubmission[]).map((s) => [s.assignment_id, s])
  );

  const unassignedAssignments = allAssignments.filter((a) => !a.module_id);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-heading font-semibold text-evergreen-dark">Modules</h1>
        <p className="text-sm text-evergreen-dark/60 mt-1">Program content and assignments.</p>
      </div>

      {allModules.length === 0 && unassignedAssignments.length === 0 ? (
        <EmptyState title="No modules yet" description="Your facilitator hasn't published any content yet." />
      ) : (
        <div className="space-y-4">
          {allModules.map((m) => {
            const moduleAssignments = allAssignments.filter((a) => a.module_id === m.id);
            const submittedCount = moduleAssignments.filter((a) => submittedByAssignment.has(a.id)).length;
            const pct = moduleAssignments.length
              ? Math.round((submittedCount / moduleAssignments.length) * 100)
              : 0;

            return (
              <Link key={m.id} href={`/vuka/modules/${m.id}`} className="card p-5 block hover:border-gold/40 transition">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-heading font-medium text-evergreen-dark">{m.title}</p>
                    {m.description && (
                      <p className="text-sm text-evergreen-dark/60 mt-1 line-clamp-2">{m.description}</p>
                    )}
                  </div>
                  <Badge color="neutral">
                    {moduleAssignments.length} assignment{moduleAssignments.length !== 1 ? "s" : ""}
                  </Badge>
                </div>
                {moduleAssignments.length > 0 && (
                  <div className="mt-4">
                    <div className="flex justify-between text-xs text-evergreen-dark/50 mb-1">
                      <span>
                        {submittedCount}/{moduleAssignments.length} submitted
                      </span>
                      <span>{pct}%</span>
                    </div>
                    <ProgressBar value={pct} />
                  </div>
                )}
              </Link>
            );
          })}

          {unassignedAssignments.length > 0 && (
            <div>
              <p className="font-heading font-medium text-evergreen-dark mb-3">Other assignments</p>
              <div className="space-y-4">
                {unassignedAssignments.map((a) => (
                  <AssignmentCard
                    key={a.id}
                    assignment={a}
                    participantId={participant.id}
                    submission={submittedByAssignment.get(a.id) ?? null}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
