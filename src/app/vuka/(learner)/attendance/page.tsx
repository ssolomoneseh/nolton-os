import { createClient } from "@/lib/supabase/server";
import { getCurrentParticipant } from "@/lib/data/vuka";
import { EmptyState, StatCard, Badge } from "@/components/ui";
import { CheckInButton } from "@/components/vuka/CheckInButton";
import { formatDate } from "@/lib/dates";
import { hasSessionOccurred, isCheckInOpen } from "@/lib/vuka-time";
import type { VukaAttendance, VukaSession } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function VukaAttendancePage() {
  const participant = await getCurrentParticipant();
  const supabase = createClient();

  const [{ data: sessions }, { data: attendance }] = await Promise.all([
    supabase.from("vuka_sessions").select("*").order("session_date", { ascending: false }),
    supabase.from("vuka_attendance").select("*").eq("participant_id", participant.id),
  ]);

  const allSessions = (sessions ?? []) as VukaSession[];
  const attendedSessionIds = new Set(
    ((attendance ?? []) as VukaAttendance[]).map((a) => a.session_id)
  );

  const held = allSessions.filter((s) => hasSessionOccurred(s));
  const attendancePct = held.length
    ? Math.round((held.filter((s) => attendedSessionIds.has(s.id)).length / held.length) * 100)
    : 0;

  const openSession = allSessions.find((s) => !attendedSessionIds.has(s.id) && isCheckInOpen(s));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-heading font-semibold text-evergreen-dark">Attendance</h1>
        <p className="text-sm text-evergreen-dark/60 mt-1">Check in during live classes.</p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <StatCard label="Classes attended" value={`${held.filter((s) => attendedSessionIds.has(s.id)).length}/${held.length}`} />
        <StatCard label="Attendance rate" value={`${attendancePct}%`} accent="gold" />
      </div>

      {openSession && (
        <div className="card p-5 border-gold/40">
          <p className="font-heading font-medium text-evergreen-dark">{openSession.title}</p>
          <p className="text-sm text-evergreen-dark/60 mt-1">
            {formatDate(openSession.session_date)}
            {openSession.start_time ? ` · ${openSession.start_time.slice(0, 5)}` : ""} — check-in is open now.
          </p>
          <div className="mt-3">
            <CheckInButton sessionId={openSession.id} />
          </div>
        </div>
      )}

      <section>
        <h2 className="text-lg font-heading font-semibold text-evergreen-dark mb-3">Class history</h2>
        {allSessions.length === 0 ? (
          <EmptyState title="No classes scheduled yet" />
        ) : (
          <div className="card divide-y divide-evergreen/5">
            {allSessions.map((s) => {
              const wasHeld = hasSessionOccurred(s);
              const attended = attendedSessionIds.has(s.id);
              return (
                <div key={s.id} className="flex items-center justify-between px-5 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-evergreen-dark truncate">{s.title}</p>
                    <p className="text-xs text-evergreen-dark/50">
                      {formatDate(s.session_date)}
                      {s.start_time ? ` · ${s.start_time.slice(0, 5)}` : ""}
                    </p>
                  </div>
                  {attended ? (
                    <Badge color="green">Attended</Badge>
                  ) : wasHeld ? (
                    <Badge color="red">Missed</Badge>
                  ) : (
                    <Badge color="neutral">Upcoming</Badge>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
