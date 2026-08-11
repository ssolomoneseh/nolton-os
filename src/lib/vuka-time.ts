// Nolton Africa operates on Africa/Lagos time, a fixed UTC+1 with no DST,
// so a hardcoded offset is safe (see TIMEZONE in lib/dates.ts for the same
// assumption elsewhere in the app).
const CHECK_IN_OPENS_BEFORE_MINUTES = 15;
const CHECK_IN_CLOSES_AFTER_MINUTES = 120;

export function sessionStartInstant(session: {
  session_date: string;
  start_time: string | null;
}): Date | null {
  if (!session.start_time) return null;
  const time = session.start_time.length === 5 ? `${session.start_time}:00` : session.start_time;
  return new Date(`${session.session_date}T${time}+01:00`);
}

export function checkInWindow(session: { session_date: string; start_time: string | null }): {
  opensAt: Date;
  closesAt: Date;
} | null {
  const start = sessionStartInstant(session);
  if (!start) return null;
  return {
    opensAt: new Date(start.getTime() - CHECK_IN_OPENS_BEFORE_MINUTES * 60 * 1000),
    closesAt: new Date(start.getTime() + CHECK_IN_CLOSES_AFTER_MINUTES * 60 * 1000),
  };
}

export function isCheckInOpen(session: { session_date: string; start_time: string | null }): boolean {
  const window = checkInWindow(session);
  if (!window) return true;
  const now = new Date();
  return now >= window.opensAt && now <= window.closesAt;
}

// Whether a session's start time has already passed — used to tell "held"
// classes apart from upcoming ones. A session with no start_time is treated
// as held once its calendar day (in Africa/Lagos time) has ended.
export function hasSessionOccurred(session: { session_date: string; start_time: string | null }): boolean {
  const start = sessionStartInstant(session) ?? new Date(`${session.session_date}T23:59:59+01:00`);
  return start <= new Date();
}
