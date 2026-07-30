"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/data/profile";

export interface ActionResult {
  error?: string;
}

export async function createMeeting(input: {
  title: string;
  date: string;
  start_time: string | null;
  location: string | null;
  agenda: string | null;
  project_id: string | null;
  attendee_user_ids: string[];
  attendee_external_names: string[];
}): Promise<ActionResult> {
  const profile = await getCurrentProfile();
  const supabase = createClient();

  const { data: meeting, error } = await supabase
    .from("meetings")
    .insert({
      title: input.title,
      date: input.date,
      start_time: input.start_time,
      location: input.location,
      agenda: input.agenda,
      project_id: input.project_id,
      created_by: profile.id,
    })
    .select("id")
    .single();

  if (error || !meeting) return { error: error?.message ?? "Could not create meeting." };

  const attendeeRows = [
    ...input.attendee_user_ids.map((user_id) => ({ meeting_id: meeting.id, user_id, external_name: null })),
    ...input.attendee_external_names
      .filter((n) => n.trim())
      .map((external_name) => ({ meeting_id: meeting.id, user_id: null, external_name: external_name.trim() })),
  ];

  if (attendeeRows.length > 0) {
    await supabase.from("meeting_attendees").insert(attendeeRows);
  }

  revalidatePath("/calendar");
  revalidatePath("/");
  return {};
}

export async function deleteMeeting(meetingId: string): Promise<ActionResult> {
  const supabase = createClient();
  const { error } = await supabase.from("meetings").delete().eq("id", meetingId);
  if (error) return { error: error.message };

  revalidatePath("/calendar");
  revalidatePath("/");
  return {};
}
