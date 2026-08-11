"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentProfile } from "@/lib/data/profile";
import { getOptionalParticipant } from "@/lib/data/vuka";
import { aggregateZoomParticipants, fetchZoomParticipants } from "@/lib/zoom";
import { checkInWindow } from "@/lib/vuka-time";
import type { SubmissionType } from "@/lib/types";

export interface ActionResult {
  error?: string;
}

async function requireAdminProfile() {
  const profile = await getCurrentProfile();
  if (profile.role !== "admin") return null;
  return profile;
}

// =========================================================================
// PARTICIPANTS (bulk invite, activate/deactivate)
// =========================================================================
function parseParticipantLines(raw: string): { email: string; full_name: string }[] {
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const commaIdx = line.lastIndexOf(",");
      if (commaIdx !== -1) {
        return {
          full_name: line.slice(0, commaIdx).trim(),
          email: line.slice(commaIdx + 1).trim(),
        };
      }
      return { full_name: line.split("@")[0], email: line };
    })
    .filter((r) => r.email.includes("@"));
}

export async function bulkInviteParticipants(
  rawText: string
): Promise<ActionResult & { invited?: number; failed?: { email: string; error: string }[] }> {
  const admin = await requireAdminProfile();
  if (!admin) return { error: "Only admins can invite participants." };

  const entries = parseParticipantLines(rawText);
  if (entries.length === 0) return { error: "No valid email addresses found. One per line, e.g. \"Jane Doe, jane@example.com\"." };

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const adminClient = createAdminClient();
  const failed: { email: string; error: string }[] = [];
  let invited = 0;

  for (const entry of entries) {
    const { error } = await adminClient.auth.admin.inviteUserByEmail(entry.email, {
      redirectTo: `${siteUrl}/auth/callback`,
      data: { account_type: "vuka_participant", full_name: entry.full_name },
    });
    if (error) failed.push({ email: entry.email, error: error.message });
    else invited += 1;
  }

  revalidatePath("/vuka/admin");
  return { invited, failed };
}

export async function setParticipantActive(participantId: string, active: boolean): Promise<ActionResult> {
  const admin = await requireAdminProfile();
  if (!admin) return { error: "Only admins can change a participant's status." };

  const supabase = createClient();
  const { error } = await supabase.from("vuka_participants").update({ active }).eq("id", participantId);
  if (error) return { error: error.message };

  revalidatePath("/vuka/admin");
  return {};
}

// =========================================================================
// PROGRAM SETTINGS
// =========================================================================
export async function updateVukaSettings(input: {
  program_name: string;
  intro_video_url: string | null;
  welcome_message: string | null;
}): Promise<ActionResult> {
  const admin = await requireAdminProfile();
  if (!admin) return { error: "Only admins can update program settings." };

  const supabase = createClient();
  const { error } = await supabase
    .from("vuka_settings")
    .update({ ...input, updated_at: new Date().toISOString() })
    .eq("id", 1);
  if (error) return { error: error.message };

  revalidatePath("/vuka");
  revalidatePath("/vuka/admin");
  return {};
}

// =========================================================================
// MODULES
// =========================================================================
export async function createModule(input: {
  title: string;
  description: string | null;
  order_index: number;
  resource_url: string | null;
}): Promise<ActionResult> {
  const admin = await requireAdminProfile();
  if (!admin) return { error: "Only admins can create modules." };

  const supabase = createClient();
  const { error } = await supabase.from("vuka_modules").insert({ ...input, created_by: admin.id });
  if (error) return { error: error.message };

  revalidatePath("/vuka/admin/modules");
  revalidatePath("/vuka/modules");
  return {};
}

export async function updateModule(
  id: string,
  input: { title: string; description: string | null; order_index: number; resource_url: string | null }
): Promise<ActionResult> {
  const admin = await requireAdminProfile();
  if (!admin) return { error: "Only admins can edit modules." };

  const supabase = createClient();
  const { error } = await supabase.from("vuka_modules").update(input).eq("id", id);
  if (error) return { error: error.message };

  revalidatePath("/vuka/admin/modules");
  revalidatePath("/vuka/modules");
  return {};
}

export async function deleteModule(id: string): Promise<ActionResult> {
  const admin = await requireAdminProfile();
  if (!admin) return { error: "Only admins can delete modules." };

  const supabase = createClient();
  const { error } = await supabase.from("vuka_modules").delete().eq("id", id);
  if (error) return { error: error.message };

  revalidatePath("/vuka/admin/modules");
  revalidatePath("/vuka/modules");
  return {};
}

// =========================================================================
// ASSIGNMENTS
// =========================================================================
export async function createAssignment(input: {
  module_id: string | null;
  title: string;
  description: string | null;
  due_at: string;
  points: number;
  submission_type: SubmissionType;
}): Promise<ActionResult> {
  const admin = await requireAdminProfile();
  if (!admin) return { error: "Only admins can create assignments." };

  const supabase = createClient();
  const { error } = await supabase.from("vuka_assignments").insert({ ...input, created_by: admin.id });
  if (error) return { error: error.message };

  revalidatePath("/vuka/admin/modules");
  revalidatePath("/vuka/modules");
  return {};
}

export async function updateAssignment(
  id: string,
  input: {
    module_id: string | null;
    title: string;
    description: string | null;
    due_at: string;
    points: number;
    submission_type: SubmissionType;
  }
): Promise<ActionResult> {
  const admin = await requireAdminProfile();
  if (!admin) return { error: "Only admins can edit assignments." };

  const supabase = createClient();
  const { error } = await supabase.from("vuka_assignments").update(input).eq("id", id);
  if (error) return { error: error.message };

  revalidatePath("/vuka/admin/modules");
  revalidatePath("/vuka/modules");
  return {};
}

export async function deleteAssignment(id: string): Promise<ActionResult> {
  const admin = await requireAdminProfile();
  if (!admin) return { error: "Only admins can delete assignments." };

  const supabase = createClient();
  const { error } = await supabase.from("vuka_assignments").delete().eq("id", id);
  if (error) return { error: error.message };

  revalidatePath("/vuka/admin/modules");
  revalidatePath("/vuka/modules");
  return {};
}

// =========================================================================
// SUBMISSIONS
// =========================================================================
export async function submitAssignment(input: {
  assignment_id: string;
  content_text?: string | null;
  content_link?: string | null;
  file_path?: string | null;
}): Promise<ActionResult> {
  const participant = await getOptionalParticipant();
  if (!participant) return { error: "You need to be signed in as a Vuka participant." };

  const supabase = createClient();
  const { error } = await supabase.from("vuka_submissions").upsert(
    {
      assignment_id: input.assignment_id,
      participant_id: participant.id,
      content_text: input.content_text ?? null,
      content_link: input.content_link ?? null,
      file_path: input.file_path ?? null,
      submitted_at: new Date().toISOString(),
    },
    { onConflict: "assignment_id,participant_id" }
  );
  if (error) return { error: error.message };

  revalidatePath("/vuka/modules");
  revalidatePath("/vuka");
  return {};
}

export async function gradeSubmission(
  submissionId: string,
  input: { grade: number | null; feedback: string | null }
): Promise<ActionResult> {
  const admin = await requireAdminProfile();
  if (!admin) return { error: "Only admins can grade submissions." };

  const supabase = createClient();
  const { error } = await supabase
    .from("vuka_submissions")
    .update({
      grade: input.grade,
      feedback: input.feedback,
      graded_by: admin.id,
      graded_at: new Date().toISOString(),
    })
    .eq("id", submissionId);
  if (error) return { error: error.message };

  revalidatePath("/vuka/admin");
  return {};
}

// =========================================================================
// SESSIONS & ATTENDANCE
// =========================================================================
export async function createSession(input: {
  title: string;
  session_date: string;
  start_time: string | null;
  zoom_meeting_id: string | null;
}): Promise<ActionResult> {
  const admin = await requireAdminProfile();
  if (!admin) return { error: "Only admins can create sessions." };

  const supabase = createClient();
  const { error } = await supabase.from("vuka_sessions").insert({ ...input, created_by: admin.id });
  if (error) return { error: error.message };

  revalidatePath("/vuka/admin/sessions");
  revalidatePath("/vuka/attendance");
  return {};
}

export async function updateSession(
  id: string,
  input: { title: string; session_date: string; start_time: string | null; zoom_meeting_id: string | null }
): Promise<ActionResult> {
  const admin = await requireAdminProfile();
  if (!admin) return { error: "Only admins can edit sessions." };

  const supabase = createClient();
  const { error } = await supabase.from("vuka_sessions").update(input).eq("id", id);
  if (error) return { error: error.message };

  revalidatePath("/vuka/admin/sessions");
  revalidatePath("/vuka/attendance");
  return {};
}

export async function deleteSession(id: string): Promise<ActionResult> {
  const admin = await requireAdminProfile();
  if (!admin) return { error: "Only admins can delete sessions." };

  const supabase = createClient();
  const { error } = await supabase.from("vuka_sessions").delete().eq("id", id);
  if (error) return { error: error.message };

  revalidatePath("/vuka/admin/sessions");
  revalidatePath("/vuka/attendance");
  return {};
}

export async function selfCheckIn(sessionId: string): Promise<ActionResult> {
  const participant = await getOptionalParticipant();
  if (!participant) return { error: "You need to be signed in as a Vuka participant." };

  const supabase = createClient();
  const { data: session, error: sessionError } = await supabase
    .from("vuka_sessions")
    .select("*")
    .eq("id", sessionId)
    .single();
  if (sessionError || !session) return { error: "Session not found." };

  const window = checkInWindow(session);
  if (window) {
    const now = new Date();
    if (now < window.opensAt || now > window.closesAt) {
      return { error: "Check-in is only open from 15 minutes before class starts until 2 hours after it begins." };
    }
  }

  const { error } = await supabase.from("vuka_attendance").insert({
    session_id: sessionId,
    participant_id: participant.id,
    method: "self_checkin",
  });
  if (error) {
    if (error.code === "23505") return { error: "You've already checked in for this session." };
    return { error: error.message };
  }

  revalidatePath("/vuka/attendance");
  revalidatePath("/vuka");
  return {};
}

export async function manualMarkAttendance(
  sessionId: string,
  participantId: string,
  present: boolean
): Promise<ActionResult> {
  const admin = await requireAdminProfile();
  if (!admin) return { error: "Only admins can mark attendance." };

  const supabase = createClient();

  if (!present) {
    const { error } = await supabase
      .from("vuka_attendance")
      .delete()
      .eq("session_id", sessionId)
      .eq("participant_id", participantId);
    if (error) return { error: error.message };
    revalidatePath("/vuka/admin/sessions");
    revalidatePath(`/vuka/admin/participants/${participantId}`);
    return {};
  }

  const { error } = await supabase
    .from("vuka_attendance")
    .upsert(
      { session_id: sessionId, participant_id: participantId, method: "manual" },
      { onConflict: "session_id,participant_id" }
    );
  if (error) return { error: error.message };

  revalidatePath("/vuka/admin/sessions");
  revalidatePath(`/vuka/admin/participants/${participantId}`);
  return {};
}

export interface ZoomSyncResult extends ActionResult {
  matched?: number;
  unmatched?: string[];
}

// Pulls the Zoom past-meeting participant report for a session's
// zoom_meeting_id, matches attendees to participants by email, and
// upserts attendance rows. Requires a Zoom Pro+ account — see lib/zoom.ts.
export async function syncZoomAttendance(sessionId: string): Promise<ZoomSyncResult> {
  const admin = await requireAdminProfile();
  if (!admin) return { error: "Only admins can sync Zoom attendance." };

  const supabase = createClient();
  const { data: session, error: sessionError } = await supabase
    .from("vuka_sessions")
    .select("*")
    .eq("id", sessionId)
    .single();
  if (sessionError || !session) return { error: "Session not found." };
  if (!session.zoom_meeting_id) return { error: "This session has no Zoom meeting ID set." };

  let attendees;
  try {
    const raw = await fetchZoomParticipants(session.zoom_meeting_id);
    attendees = aggregateZoomParticipants(raw);
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Failed to fetch Zoom participants." };
  }

  const { data: participants } = await supabase.from("vuka_participants").select("id, email");
  const byEmail = new Map((participants ?? []).map((p) => [p.email.trim().toLowerCase(), p.id]));

  const unmatched: string[] = [];
  let matched = 0;

  for (const attendee of attendees) {
    const participantId = byEmail.get(attendee.email);
    if (!participantId) {
      unmatched.push(attendee.email);
      continue;
    }
    const { error } = await supabase.from("vuka_attendance").upsert(
      {
        session_id: sessionId,
        participant_id: participantId,
        method: "zoom_sync",
        joined_at: attendee.firstJoin,
        duration_minutes: Math.round(attendee.totalDurationSeconds / 60),
      },
      { onConflict: "session_id,participant_id" }
    );
    if (!error) matched += 1;
  }

  revalidatePath("/vuka/admin/sessions");
  revalidatePath("/vuka/admin");
  return { matched, unmatched };
}
