import type { Meeting } from "@/lib/types";

// Meetings are visible to every active user (title/time/location are shared
// company-wide), but if a meeting is linked to a project, its agenda/notes
// are only for people who can see that project. This runs server-side before
// the meeting ever reaches the client, so it's a real enforcement point, not
// UI hiding.
export function scopeMeetingAgenda(
  meeting: Meeting,
  visibleProjectIds: Set<string>,
  isAdmin: boolean
): Meeting {
  if (!meeting.project_id) return meeting;
  if (isAdmin || visibleProjectIds.has(meeting.project_id)) return meeting;
  return { ...meeting, agenda: null };
}
