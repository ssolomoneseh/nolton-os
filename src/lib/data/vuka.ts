import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { hasSessionOccurred } from "@/lib/vuka-time";
import type {
  Profile,
  VukaAssignment,
  VukaAttendance,
  VukaParticipant,
  VukaParticipantAchievement,
  VukaSession,
  VukaSubmission,
} from "@/lib/types";

// Fetches the signed-in learner's participant row. A signed-in staff member
// with no participant row is sent to the admin backend instead; anyone with
// neither row goes to /login. This mirrors getCurrentProfile()/requireAdmin()
// in lib/data/profile.ts and is designed so the two never redirect-loop
// each other — see the migration notes in 0002_vuka.sql for the identity model.
export async function getCurrentParticipant(): Promise<VukaParticipant> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: participant } = await supabase
    .from("vuka_participants")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (participant) {
    if (!participant.active) redirect("/login");
    return participant as VukaParticipant;
  }

  const { data: staff } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", user.id)
    .maybeSingle();

  redirect(staff ? "/vuka/admin" : "/login");
}

// Fetches the signed-in admin's staff profile for the Vuka admin backend.
// A signed-in learner is sent back to their own dashboard; anyone with
// neither row goes to /login.
export async function requireVukaAdmin(): Promise<Profile> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (profile) {
    if (!profile.active) redirect("/login");
    if (profile.role !== "admin") redirect("/vuka");
    return profile as Profile;
  }

  const { data: participant } = await supabase
    .from("vuka_participants")
    .select("id")
    .eq("id", user.id)
    .maybeSingle();

  redirect(participant ? "/vuka" : "/login");
}

// Non-redirecting lookup for use inside server actions, where an
// authorization failure should return a graceful error to the caller
// rather than navigate them away mid-mutation (mirrors how lib/actions/team.ts
// uses getCurrentProfile() + a manual role check instead of requireAdmin()).
export async function getOptionalParticipant(): Promise<VukaParticipant | null> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data } = await supabase
    .from("vuka_participants")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (!data || !data.active) return null;
  return data as VukaParticipant;
}

export interface ParticipantOverviewRow {
  participant: VukaParticipant;
  lastSignInAt: string | null;
  sessionsHeld: number;
  sessionsAttended: number;
  attendancePct: number;
  assignmentsPastDue: number;
  submittedOnTime: number;
  submittedLate: number;
  missing: number;
  achievementsCount: number;
  engagementScore: number;
  atRisk: boolean;
}

// Admin-only aggregate: per-participant attendance + submission stats plus
// last_sign_in_at (only available via the service-role client — Supabase
// doesn't expose auth.users to the anon/RLS-bound client). Built in
// application code rather than a SQL view since auth.users isn't reachable
// from a plain public-schema view without service-role rights either.
export async function getAdminOverview(): Promise<ParticipantOverviewRow[]> {
  const supabase = createClient();
  const admin = createAdminClient();

  const [
    { data: participants },
    { data: sessions },
    { data: attendance },
    { data: assignments },
    { data: submissions },
    { data: achievements },
    { data: usersList },
  ] = await Promise.all([
    supabase.from("vuka_participants").select("*").order("full_name"),
    supabase.from("vuka_sessions").select("*"),
    supabase.from("vuka_attendance").select("*"),
    supabase.from("vuka_assignments").select("*"),
    supabase.from("vuka_submissions").select("*"),
    supabase.from("vuka_participant_achievements").select("*"),
    admin.auth.admin.listUsers({ perPage: 200 }),
  ]);

  const allParticipants = (participants ?? []) as VukaParticipant[];
  const allSessions = (sessions ?? []) as VukaSession[];
  const allAttendance = (attendance ?? []) as VukaAttendance[];
  const allAssignments = (assignments ?? []) as VukaAssignment[];
  const allSubmissions = (submissions ?? []) as VukaSubmission[];
  const allAchievements = (achievements ?? []) as VukaParticipantAchievement[];

  const lastSignInMap = new Map(
    (usersList?.users ?? []).map((u) => [u.id, u.last_sign_in_at ?? null])
  );

  const now = new Date();
  const sessionsHeld = allSessions.filter((s) => hasSessionOccurred(s)).length;
  const pastDueAssignments = allAssignments.filter((a) => new Date(a.due_at) <= now);

  return allParticipants.map((participant) => {
    const mySubmissions = allSubmissions.filter((s) => s.participant_id === participant.id);
    const myAttendance = allAttendance.filter((a) => a.participant_id === participant.id);
    const submittedIds = new Set(mySubmissions.map((s) => s.assignment_id));

    const submittedOnTime = mySubmissions.filter((s) => !s.is_late).length;
    const submittedLate = mySubmissions.filter((s) => s.is_late).length;
    const missing = pastDueAssignments.filter((a) => !submittedIds.has(a.id)).length;

    const attendancePct = sessionsHeld > 0 ? Math.round((myAttendance.length / sessionsHeld) * 100) : 0;
    const submissionRate =
      pastDueAssignments.length > 0
        ? Math.round(((submittedOnTime + submittedLate) / pastDueAssignments.length) * 100)
        : 100;

    const engagementScore =
      sessionsHeld > 0 || pastDueAssignments.length > 0
        ? Math.round((attendancePct + submissionRate) / 2)
        : 100;

    return {
      participant,
      lastSignInAt: lastSignInMap.get(participant.id) ?? null,
      sessionsHeld,
      sessionsAttended: myAttendance.length,
      attendancePct,
      assignmentsPastDue: pastDueAssignments.length,
      submittedOnTime,
      submittedLate,
      missing,
      achievementsCount: allAchievements.filter((a) => a.participant_id === participant.id).length,
      engagementScore,
      atRisk: engagementScore < 50 || missing >= 2,
    };
  });
}
