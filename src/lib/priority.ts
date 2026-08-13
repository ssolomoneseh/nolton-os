import { todayISO } from "@/lib/dates";
import type { TaskPriority } from "@/lib/types";

// Priority is fully automatic, computed fresh from the due date every time
// it's displayed — never stored as a fixed manual choice — so it advances
// on its own as a deadline approaches without anyone having to re-edit it.
//
// Thresholds: overdue or due within 7 days = High, within 21 days = Med,
// further out (or no due date at all) = Low.
export function computePriority(dueDate: string | null): TaskPriority {
  if (!dueDate) return "Low";

  const today = todayISO();
  const daysUntil = Math.round(
    (new Date(`${dueDate}T00:00:00Z`).getTime() - new Date(`${today}T00:00:00Z`).getTime()) / 86_400_000
  );

  if (daysUntil <= 7) return "High";
  if (daysUntil <= 21) return "Med";
  return "Low";
}
