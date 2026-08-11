// Zoom Server-to-Server OAuth client. Requires a Zoom Pro (or higher) account
// — the past-meeting participant report API is not available on Zoom's free
// Basic plan. Create a "Server-to-Server OAuth" app at
// marketplace.zoom.us/develop/create (free to create) and add the
// "report:read:list_meeting_participants:admin" scope, then put its
// Account ID / Client ID / Client Secret in .env.local.

export interface ZoomParticipant {
  id: string;
  user_email: string;
  name: string;
  join_time: string;
  leave_time: string;
  duration: number; // seconds
}

async function getZoomAccessToken(): Promise<string> {
  const accountId = process.env.ZOOM_ACCOUNT_ID;
  const clientId = process.env.ZOOM_CLIENT_ID;
  const clientSecret = process.env.ZOOM_CLIENT_SECRET;

  if (!accountId || !clientId || !clientSecret) {
    throw new Error(
      "Zoom isn't configured. Set ZOOM_ACCOUNT_ID, ZOOM_CLIENT_ID, and ZOOM_CLIENT_SECRET."
    );
  }

  const basic = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const res = await fetch(
    `https://zoom.us/oauth/token?grant_type=account_credentials&account_id=${encodeURIComponent(accountId)}`,
    { method: "POST", headers: { Authorization: `Basic ${basic}` } }
  );

  if (!res.ok) {
    throw new Error(`Zoom authentication failed (${res.status}). Check your Zoom app credentials.`);
  }

  const data = await res.json();
  return data.access_token as string;
}

// Fetches every participant record for a past meeting, paginated. A single
// person can appear more than once if they left and rejoined — the caller
// is responsible for aggregating by email.
export async function fetchZoomParticipants(meetingId: string): Promise<ZoomParticipant[]> {
  const token = await getZoomAccessToken();
  const participants: ZoomParticipant[] = [];
  let nextPageToken = "";

  do {
    const url = new URL(
      `https://api.zoom.us/v2/report/meetings/${encodeURIComponent(meetingId)}/participants`
    );
    url.searchParams.set("page_size", "300");
    if (nextPageToken) url.searchParams.set("next_page_token", nextPageToken);

    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Zoom API error ${res.status}: ${body}`);
    }

    const data = await res.json();
    participants.push(...(data.participants ?? []));
    nextPageToken = data.next_page_token || "";
  } while (nextPageToken);

  return participants;
}

export interface AggregatedZoomAttendee {
  email: string;
  name: string;
  firstJoin: string;
  totalDurationSeconds: number;
}

// Collapses repeated join/leave records for the same email into one row per
// attendee, since Zoom logs a new entry every time someone reconnects.
export function aggregateZoomParticipants(participants: ZoomParticipant[]): AggregatedZoomAttendee[] {
  const byEmail = new Map<string, AggregatedZoomAttendee>();

  for (const p of participants) {
    const email = (p.user_email || "").trim().toLowerCase();
    if (!email) continue;

    const existing = byEmail.get(email);
    if (existing) {
      existing.totalDurationSeconds += p.duration || 0;
      if (p.join_time && p.join_time < existing.firstJoin) existing.firstJoin = p.join_time;
    } else {
      byEmail.set(email, {
        email,
        name: p.name,
        firstJoin: p.join_time,
        totalDurationSeconds: p.duration || 0,
      });
    }
  }

  return Array.from(byEmail.values());
}
