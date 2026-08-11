import { createClient } from "@/lib/supabase/server";
import { getCurrentParticipant } from "@/lib/data/vuka";
import { EmptyState } from "@/components/ui";
import { formatDate } from "@/lib/dates";
import type { VukaAchievement, VukaParticipantAchievement } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function VukaAchievementsPage() {
  const participant = await getCurrentParticipant();
  const supabase = createClient();

  const [{ data: achievements }, { data: earned }] = await Promise.all([
    supabase.from("vuka_achievements").select("*"),
    supabase.from("vuka_participant_achievements").select("*").eq("participant_id", participant.id),
  ]);

  const allAchievements = (achievements ?? []) as VukaAchievement[];
  const earnedMap = new Map(
    ((earned ?? []) as VukaParticipantAchievement[]).map((e) => [e.achievement_id, e.earned_at])
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-heading font-semibold text-evergreen-dark">Achievements</h1>
        <p className="text-sm text-evergreen-dark/60 mt-1">
          {earnedMap.size}/{allAchievements.length} earned. Badges unlock automatically as you attend classes and
          submit assignments.
        </p>
      </div>

      {allAchievements.length === 0 ? (
        <EmptyState title="No badges set up yet" />
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {allAchievements.map((ach) => {
            const earnedAt = earnedMap.get(ach.id);
            return (
              <div key={ach.id} className={`card p-5 text-center ${earnedAt ? "" : "opacity-40 grayscale"}`}>
                <div className="text-4xl">{ach.icon}</div>
                <p className="font-heading font-medium text-evergreen-dark mt-2">{ach.title}</p>
                {ach.description && <p className="text-xs text-evergreen-dark/60 mt-1">{ach.description}</p>}
                <p className="text-xs text-evergreen-dark/40 mt-2">
                  {earnedAt ? `Earned ${formatDate(earnedAt)}` : "Not earned yet"}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
