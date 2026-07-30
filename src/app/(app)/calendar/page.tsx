import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/data/profile";
import { buildMonthGrid, monthLabel, shiftMonth, currentMonthKey } from "@/lib/calendar-grid";
import { scopeMeetingAgenda } from "@/lib/data/meetings";
import { formatDate, todayISO } from "@/lib/dates";
import { ErrorState, EmptyState } from "@/components/ui";
import { MeetingFormModal } from "@/components/calendar/MeetingFormModal";
import { DeleteMeetingButton } from "@/components/calendar/DeleteMeetingButton";
import { PlusIcon } from "@/components/icons";
import type { Meeting, Profile, Project } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: { month?: string };
}) {
  const profile = await getCurrentProfile();
  const supabase = createClient();
  const isAdmin = profile.role === "admin";

  const monthKey = searchParams.month || currentMonthKey();
  const weeks = buildMonthGrid(monthKey);
  const gridStart = weeks[0][0];
  const gridEnd = weeks[weeks.length - 1][6];
  const today = todayISO();

  const [{ data: monthMeetings, error }, { data: upcoming }, { data: projects }, { data: team }] =
    await Promise.all([
      supabase.from("meetings").select("*").gte("date", gridStart).lte("date", gridEnd).order("date"),
      supabase
        .from("meetings")
        .select("*")
        .gte("date", today)
        .order("date", { ascending: true })
        .order("start_time", { ascending: true })
        .limit(8),
      supabase.from("projects").select("id, name"),
      supabase.from("profiles").select("*").eq("active", true).order("full_name"),
    ]);

  if (error) return <ErrorState message={error.message} />;

  const visibleProjectIds = new Set(((projects ?? []) as Pick<Project, "id" | "name">[]).map((p) => p.id));
  const scopedMonthMeetings = ((monthMeetings ?? []) as Meeting[]).map((m) =>
    scopeMeetingAgenda(m, visibleProjectIds, isAdmin)
  );
  const scopedUpcoming = ((upcoming ?? []) as Meeting[]).map((m) => scopeMeetingAgenda(m, visibleProjectIds, isAdmin));

  const meetingsByDate = new Map<string, Meeting[]>();
  for (const m of scopedMonthMeetings) {
    if (!meetingsByDate.has(m.date)) meetingsByDate.set(m.date, []);
    meetingsByDate.get(m.date)!.push(m);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-heading font-semibold text-evergreen-dark">Calendar</h1>
          <p className="text-sm text-evergreen-dark/60 mt-1">Company meetings and engagements.</p>
        </div>
        <MeetingFormModal
          team={(team ?? []) as Profile[]}
          projects={(projects ?? []) as Pick<Project, "id" | "name">[]}
          trigger={(open) => (
            <button onClick={open} className="btn-gold">
              <PlusIcon className="w-4 h-4" />
              New meeting
            </button>
          )}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 card p-4">
          <div className="flex items-center justify-between mb-4">
            <Link href={`/calendar?month=${shiftMonth(monthKey, -1)}`} className="btn-secondary !px-3 !py-1.5 text-xs">
              ← Prev
            </Link>
            <p className="font-heading font-medium text-evergreen-dark">{monthLabel(monthKey)}</p>
            <Link href={`/calendar?month=${shiftMonth(monthKey, 1)}`} className="btn-secondary !px-3 !py-1.5 text-xs">
              Next →
            </Link>
          </div>
          <div className="grid grid-cols-7 gap-px bg-evergreen/10 rounded-lg overflow-hidden text-xs">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <div key={d} className="bg-evergreen/5 text-center py-1.5 font-medium text-evergreen-dark/50">
                {d}
              </div>
            ))}
            {weeks.flat().map((dateStr) => {
              const inMonth = dateStr.slice(0, 7) === monthKey;
              const isToday = dateStr === today;
              const dayMeetings = meetingsByDate.get(dateStr) ?? [];
              return (
                <div
                  key={dateStr}
                  className={`bg-white min-h-[84px] p-1.5 ${!inMonth ? "opacity-40" : ""}`}
                >
                  <p className={`text-right pr-0.5 ${isToday ? "font-semibold text-gold-dark" : "text-evergreen-dark/60"}`}>
                    {Number(dateStr.slice(8, 10))}
                  </p>
                  <div className="space-y-0.5 mt-0.5">
                    {dayMeetings.slice(0, 2).map((m) => (
                      <div key={m.id} className="truncate rounded bg-evergreen/8 text-evergreen-dark px-1 py-0.5">
                        {m.title}
                      </div>
                    ))}
                    {dayMeetings.length > 2 && (
                      <div className="text-evergreen-dark/40">+{dayMeetings.length - 2} more</div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="card p-5">
          <p className="text-sm font-medium text-evergreen-dark mb-3">Upcoming</p>
          {scopedUpcoming.length === 0 ? (
            <EmptyState title="Nothing scheduled" description="New meetings will appear here." />
          ) : (
            <ul className="space-y-4">
              {scopedUpcoming.map((m) => (
                <li key={m.id} className="text-sm flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-medium text-evergreen-dark">{m.title}</p>
                    <p className="text-xs text-evergreen-dark/50 mt-0.5">
                      {formatDate(m.date)}
                      {m.start_time ? ` · ${m.start_time.slice(0, 5)}` : ""}
                      {m.location ? ` · ${m.location}` : ""}
                    </p>
                    {m.agenda && <p className="text-xs text-evergreen-dark/60 mt-1 line-clamp-2">{m.agenda}</p>}
                  </div>
                  {(isAdmin || m.created_by === profile.id) && (
                    <DeleteMeetingButton meetingId={m.id} title={m.title} />
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
