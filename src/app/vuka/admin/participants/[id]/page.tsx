import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { EmptyState, Badge, StatCard } from "@/components/ui";
import { ParticipantActiveToggle } from "@/components/vuka/ParticipantActiveToggle";
import { GradeForm } from "@/components/vuka/GradeForm";
import { formatDate, formatDateTime } from "@/lib/dates";
import { hasSessionOccurred } from "@/lib/vuka-time";
import type { VukaAssignment, VukaAttendance, VukaParticipant, VukaSession, VukaSubmission } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function VukaParticipantDetailPage({ params }: { params: { id: string } }) {
  const supabase = createClient();

  const [{ data: participant }, { data: sessions }, { data: attendance }, { data: assignments }, { data: submissions }] =
    await Promise.all([
      supabase.from("vuka_participants").select("*").eq("id", params.id).maybeSingle(),
      supabase.from("vuka_sessions").select("*").order("session_date", { ascending: false }),
      supabase.from("vuka_attendance").select("*").eq("participant_id", params.id),
      supabase.from("vuka_assignments").select("*").order("due_at", { ascending: false }),
      supabase.from("vuka_submissions").select("*").eq("participant_id", params.id),
    ]);

  if (!participant) notFound();

  const p = participant as VukaParticipant;
  const allSessions = (sessions ?? []) as VukaSession[];
  const attendanceBySession = new Map(((attendance ?? []) as VukaAttendance[]).map((a) => [a.session_id, a]));
  const allAssignments = (assignments ?? []) as VukaAssignment[];
  const submissionByAssignment = new Map(
    ((submissions ?? []) as VukaSubmission[]).map((s) => [s.assignment_id, s])
  );

  const fileSubmissions = ((submissions ?? []) as VukaSubmission[]).filter((s) => s.file_path);
  const signedUrls = new Map<string, string>();
  for (const s of fileSubmissions) {
    if (!s.file_path) continue;
    const { data } = await supabase.storage.from("vuka-submissions").createSignedUrl(s.file_path, 3600);
    if (data?.signedUrl) signedUrls.set(s.id, data.signedUrl);
  }

  const now = new Date();
  const held = allSessions.filter((s) => hasSessionOccurred(s));
  const attendedCount = held.filter((s) => attendanceBySession.has(s.id)).length;

  return (
    <div className="space-y-6">
      <div>
        <Link href="/vuka/admin" className="text-sm text-evergreen-dark/50 hover:text-evergreen-dark">
          ← Back to overview
        </Link>
        <div className="flex items-center justify-between flex-wrap gap-3 mt-2">
          <div>
            <h1 className="text-2xl font-heading font-semibold text-evergreen-dark">{p.full_name}</h1>
            <p className="text-sm text-evergreen-dark/60">{p.email}</p>
          </div>
          <div className="flex items-center gap-3">
            {!p.active && <Badge color="neutral">Deactivated</Badge>}
            <ParticipantActiveToggle participantId={p.id} active={p.active} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <StatCard label="Attendance" value={`${attendedCount}/${held.length}`} />
        <StatCard label="Enrolled since" value={formatDate(p.created_at)} />
      </div>

      <section>
        <h2 className="text-lg font-heading font-semibold text-evergreen-dark mb-3">Attendance log</h2>
        {allSessions.length === 0 ? (
          <EmptyState title="No classes scheduled yet" />
        ) : (
          <div className="card divide-y divide-evergreen/5">
            {allSessions.map((s) => {
              const record = attendanceBySession.get(s.id);
              const wasHeld = hasSessionOccurred(s);
              return (
                <div key={s.id} className="flex items-center justify-between px-5 py-3">
                  <div>
                    <p className="text-sm font-medium text-evergreen-dark">{s.title}</p>
                    <p className="text-xs text-evergreen-dark/50">{formatDate(s.session_date)}</p>
                  </div>
                  {record ? (
                    <div className="text-right">
                      <Badge color="green">Attended</Badge>
                      <p className="text-xs text-evergreen-dark/40 mt-1">
                        {record.method === "self_checkin" ? "Self check-in" : record.method === "zoom_sync" ? "Zoom" : "Manual"}
                        {" · "}
                        {formatDateTime(record.joined_at)}
                      </p>
                    </div>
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

      <section>
        <h2 className="text-lg font-heading font-semibold text-evergreen-dark mb-3">Assignments</h2>
        {allAssignments.length === 0 ? (
          <EmptyState title="No assignments yet" />
        ) : (
          <div className="space-y-3">
            {allAssignments.map((a) => {
              const submission = submissionByAssignment.get(a.id);
              return (
                <div key={a.id} className="card p-4">
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div>
                      <p className="font-medium text-evergreen-dark">{a.title}</p>
                      <p className="text-xs text-evergreen-dark/50">Due {formatDateTime(a.due_at)} · {a.points} pts</p>
                    </div>
                    {submission ? (
                      <Badge color={submission.is_late ? "red" : "green"}>
                        {submission.is_late ? "Late" : "On time"} · {formatDateTime(submission.submitted_at)}
                      </Badge>
                    ) : (
                      <Badge color={new Date(a.due_at) < now ? "red" : "neutral"}>
                        {new Date(a.due_at) < now ? "Missing" : "Not due yet"}
                      </Badge>
                    )}
                  </div>

                  {submission && (
                    <div className="mt-3 space-y-2">
                      {submission.content_text && (
                        <p className="text-sm text-evergreen-dark/70 bg-evergreen/5 rounded-lg px-3 py-2 whitespace-pre-wrap">
                          {submission.content_text}
                        </p>
                      )}
                      {submission.content_link && (
                        <a
                          href={submission.content_link}
                          target="_blank"
                          rel="noreferrer"
                          className="text-sm text-gold-dark hover:underline block"
                        >
                          {submission.content_link}
                        </a>
                      )}
                      {submission.file_path && signedUrls.has(submission.id) && (
                        <a
                          href={signedUrls.get(submission.id)}
                          target="_blank"
                          rel="noreferrer"
                          className="text-sm text-gold-dark hover:underline block"
                        >
                          Download submitted file →
                        </a>
                      )}
                      <GradeForm
                        submissionId={submission.id}
                        points={a.points}
                        currentGrade={submission.grade}
                        currentFeedback={submission.feedback}
                      />
                    </div>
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
