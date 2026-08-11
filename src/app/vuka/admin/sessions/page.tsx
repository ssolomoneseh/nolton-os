import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { EmptyState, Badge } from "@/components/ui";
import { SessionFormModal } from "@/components/vuka/SessionFormModal";
import { DeleteSessionButton } from "@/components/vuka/DeleteSessionButton";
import { formatDate } from "@/lib/dates";
import { hasSessionOccurred } from "@/lib/vuka-time";
import type { VukaSession } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function VukaAdminSessionsPage() {
  const supabase = createClient();
  const { data: sessions } = await supabase
    .from("vuka_sessions")
    .select("*")
    .order("session_date", { ascending: false });

  const allSessions = (sessions ?? []) as VukaSession[];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-heading font-semibold text-evergreen-dark">Class sessions</h1>
          <p className="text-sm text-evergreen-dark/60 mt-1">
            Schedule classes, then track or sync attendance for each one.
          </p>
        </div>
        <SessionFormModal />
      </div>

      {allSessions.length === 0 ? (
        <EmptyState title="No sessions yet" description="Create your first class session to start tracking attendance." />
      ) : (
        <div className="card divide-y divide-evergreen/5">
          {allSessions.map((s) => {
            const held = hasSessionOccurred(s);
            return (
              <div key={s.id} className="flex items-center justify-between px-5 py-3 gap-3">
                <Link href={`/vuka/admin/sessions/${s.id}`} className="min-w-0 hover:underline">
                  <p className="text-sm font-medium text-evergreen-dark truncate">{s.title}</p>
                  <p className="text-xs text-evergreen-dark/50">
                    {formatDate(s.session_date)}
                    {s.start_time ? ` · ${s.start_time.slice(0, 5)}` : ""}
                    {s.zoom_meeting_id ? " · Zoom-linked" : ""}
                  </p>
                </Link>
                <div className="flex items-center gap-2 shrink-0">
                  {held ? <Badge color="neutral">Held</Badge> : <Badge color="gold">Upcoming</Badge>}
                  <SessionFormModal session={s} />
                  <DeleteSessionButton sessionId={s.id} title={s.title} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
