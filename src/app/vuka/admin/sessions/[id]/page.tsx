import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ZoomSyncButton } from "@/components/vuka/ZoomSyncButton";
import { AttendanceChecklist } from "@/components/vuka/AttendanceChecklist";
import { formatDate } from "@/lib/dates";
import type { VukaAttendance, VukaParticipant, VukaSession } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function VukaAdminSessionDetailPage({ params }: { params: { id: string } }) {
  const supabase = createClient();

  const [{ data: session }, { data: participants }, { data: attendance }] = await Promise.all([
    supabase.from("vuka_sessions").select("*").eq("id", params.id).maybeSingle(),
    supabase.from("vuka_participants").select("*").eq("active", true).order("full_name"),
    supabase.from("vuka_attendance").select("*").eq("session_id", params.id),
  ]);

  if (!session) notFound();

  const s = session as VukaSession;
  const allParticipants = (participants ?? []) as VukaParticipant[];
  const attendedIds = new Set(((attendance ?? []) as VukaAttendance[]).map((a) => a.participant_id));

  return (
    <div className="space-y-6">
      <div>
        <Link href="/vuka/admin/sessions" className="text-sm text-evergreen-dark/50 hover:text-evergreen-dark">
          ← Back to sessions
        </Link>
        <h1 className="text-2xl font-heading font-semibold text-evergreen-dark mt-2">{s.title}</h1>
        <p className="text-sm text-evergreen-dark/60">
          {formatDate(s.session_date)}
          {s.start_time ? ` · ${s.start_time.slice(0, 5)}` : ""}
        </p>
      </div>

      <div className="card p-5">
        <p className="text-sm font-medium text-evergreen-dark mb-1">Sync from Zoom</p>
        {s.zoom_meeting_id ? (
          <>
            <p className="text-xs text-evergreen-dark/50 mb-3">Meeting ID: {s.zoom_meeting_id}</p>
            <ZoomSyncButton sessionId={s.id} />
          </>
        ) : (
          <p className="text-sm text-evergreen-dark/50">
            No Zoom meeting ID set for this session — add one by editing the session, or mark attendance manually
            below.
          </p>
        )}
      </div>

      <section>
        <h2 className="text-lg font-heading font-semibold text-evergreen-dark mb-3">
          Attendance ({attendedIds.size}/{allParticipants.length})
        </h2>
        <AttendanceChecklist sessionId={s.id} participants={allParticipants} attendedIds={attendedIds} />
      </section>
    </div>
  );
}
