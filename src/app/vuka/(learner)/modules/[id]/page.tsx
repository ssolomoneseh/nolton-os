import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentParticipant } from "@/lib/data/vuka";
import { EmptyState } from "@/components/ui";
import { AssignmentCard } from "@/components/vuka/AssignmentCard";
import type { VukaAssignment, VukaModule, VukaSubmission } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function VukaModuleDetailPage({ params }: { params: { id: string } }) {
  const participant = await getCurrentParticipant();
  const supabase = createClient();

  const [{ data: mod }, { data: assignments }, { data: submissions }] = await Promise.all([
    supabase.from("vuka_modules").select("*").eq("id", params.id).maybeSingle(),
    supabase.from("vuka_assignments").select("*").eq("module_id", params.id).order("due_at"),
    supabase.from("vuka_submissions").select("*").eq("participant_id", participant.id),
  ]);

  if (!mod) notFound();

  const moduleData = mod as VukaModule;
  const moduleAssignments = (assignments ?? []) as VukaAssignment[];
  const submittedByAssignment = new Map(
    ((submissions ?? []) as VukaSubmission[]).map((s) => [s.assignment_id, s])
  );

  return (
    <div className="space-y-6">
      <div>
        <Link href="/vuka/modules" className="text-sm text-evergreen-dark/50 hover:text-evergreen-dark">
          ← Back to modules
        </Link>
        <h1 className="text-2xl font-heading font-semibold text-evergreen-dark mt-2">{moduleData.title}</h1>
        {moduleData.description && (
          <p className="text-sm text-evergreen-dark/60 mt-1 whitespace-pre-wrap">{moduleData.description}</p>
        )}
        {moduleData.resource_url && (
          <a
            href={moduleData.resource_url}
            target="_blank"
            rel="noreferrer"
            className="inline-block mt-3 text-sm text-gold-dark hover:underline"
          >
            Open module resource →
          </a>
        )}
      </div>

      {moduleAssignments.length === 0 ? (
        <EmptyState title="No assignments in this module yet" />
      ) : (
        <div className="space-y-4">
          {moduleAssignments.map((a) => (
            <AssignmentCard
              key={a.id}
              assignment={a}
              participantId={participant.id}
              submission={submittedByAssignment.get(a.id) ?? null}
            />
          ))}
        </div>
      )}
    </div>
  );
}
