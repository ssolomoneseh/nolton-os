import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getCurrentParticipant } from "@/lib/data/vuka";
import { StatCard, EmptyState, ProgressBar } from "@/components/ui";
import { formatDate, formatDateTime } from "@/lib/dates";
import { toEmbedUrl } from "@/lib/video";
import { hasSessionOccurred } from "@/lib/vuka-time";
import type {
  VukaAchievement,
  VukaAssignment,
  VukaParticipantAchievement,
  VukaSession,
  VukaSettings,
  VukaSubmission,
} from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function VukaDashboardPage() {
  const participant = await getCurrentParticipant();
  const supabase = createClient();

  const [
    { data: settings },
    { data: assignments },
    { data: submissions },
    { data: sessions },
    { data: achievements },
    { data: earned },
  ] = await Promise.all([
    supabase.from("vuka_settings").select("*").eq("id", 1).maybeSingle(),
    supabase.from("vuka_assignments").select("*").order("due_at"),
    supabase.from("vuka_submissions").select("*").eq("participant_id", participant.id),
    supabase.from("vuka_sessions").select("*").order("session_date", { ascending: true }),
    supabase.from("vuka_achievements").select("*"),
    supabase.from("vuka_participant_achievements").select("*").eq("participant_id", participant.id),
  ]);

  const allAssignments = (assignments ?? []) as VukaAssignment[];
  const mySubmissions = (submissions ?? []) as VukaSubmission[];
  const submittedIds = new Set(mySubmissions.map((s) => s.assignment_id));
  const pct = allAssignments.length ? Math.round((submittedIds.size / allAssignments.length) * 100) : 0;

  const now = new Date();
  const upcoming = allAssignments
    .filter((a) => !submittedIds.has(a.id))
    .sort((a, b) => new Date(a.due_at).getTime() - new Date(b.due_at).getTime())
    .slice(0, 5);

  const allSessions = (sessions ?? []) as VukaSession[];
  const nextSession = allSessions.find((s) => !hasSessionOccurred(s));

  const allAchievements = (achievements ?? []) as VukaAchievement[];
  const earnedIds = new Set(
    ((earned ?? []) as VukaParticipantAchievement[]).map((e) => e.achievement_id)
  );

  const vukaSettings = settings as VukaSettings | null;
  const embedUrl = vukaSettings?.intro_video_url ? toEmbedUrl(vukaSettings.intro_video_url) : null;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-heading font-semibold text-evergreen-dark">
          Welcome, {participant.full_name.split(" ")[0] || "there"}.
        </h1>
        <p className="text-sm text-evergreen-dark/60 mt-1">
          {vukaSettings?.welcome_message ||
            `Here's where you stand in the ${vukaSettings?.program_name ?? "Vuka Accelerator"}.`}
        </p>
      </div>

      {embedUrl && (
        <div className="card overflow-hidden">
          <div className="aspect-video">
            <iframe
              src={embedUrl}
              className="w-full h-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              title="Program introduction"
            />
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Assignments submitted" value={`${submittedIds.size}/${allAssignments.length}`} />
        <StatCard label="Overall progress" value={`${pct}%`} accent="gold" />
        <StatCard label="Badges earned" value={earnedIds.size} />
        <StatCard label="Next class" value={nextSession ? formatDate(nextSession.session_date) : "—"} />
      </div>

      <div className="card p-5">
        <div className="flex justify-between text-xs text-evergreen-dark/50 mb-1">
          <span>Program progress</span>
          <span>{pct}%</span>
        </div>
        <ProgressBar value={pct} />
      </div>

      <section>
        <h2 className="text-lg font-heading font-semibold text-evergreen-dark mb-3">Assignments due</h2>
        {upcoming.length === 0 ? (
          <EmptyState title="You're all caught up" description="No pending assignments right now." />
        ) : (
          <div className="card divide-y divide-evergreen/5">
            {upcoming.map((a) => {
              const overdue = new Date(a.due_at) < now;
              return (
                <Link
                  key={a.id}
                  href="/vuka/modules"
                  className="flex items-center justify-between px-5 py-3 hover:bg-evergreen/5 transition"
                >
                  <span className="text-sm font-medium text-evergreen-dark">{a.title}</span>
                  <span className={`text-xs shrink-0 pl-3 ${overdue ? "text-red-600 font-medium" : "text-evergreen-dark/60"}`}>
                    {overdue ? "Overdue — " : "Due "}
                    {formatDateTime(a.due_at)}
                  </span>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-heading font-semibold text-evergreen-dark">Achievements</h2>
          <Link href="/vuka/achievements" className="text-sm text-gold-dark hover:underline">
            View all
          </Link>
        </div>
        {allAchievements.length === 0 ? (
          <p className="text-sm text-evergreen-dark/50">No badges set up yet.</p>
        ) : (
          <div className="flex flex-wrap gap-3">
            {allAchievements.map((ach) => (
              <div
                key={ach.id}
                className={`card px-4 py-3 text-center w-28 ${earnedIds.has(ach.id) ? "" : "opacity-30 grayscale"}`}
                title={ach.description ?? undefined}
              >
                <div className="text-2xl">{ach.icon}</div>
                <p className="text-xs font-medium text-evergreen-dark mt-1 truncate">{ach.title}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
