import { todayISO } from "@/lib/dates";
import type { Task } from "@/lib/types";

export interface MemberReliability {
  overdueCount: number;
  onTimeCount: number;
  lateCount: number;
  onTimeRate: number | null; // null when there's no completed-with-deadline history yet
}

type ReliabilityTask = Pick<Task, "assignee_id" | "status" | "due_date" | "completed_at">;

// Admin-facing signal for "who's keeping to deadlines": tasks currently
// overdue (due date passed, still not Done), plus among tasks that *were*
// finished with a deadline, how many landed on/before vs after that date.
export function computeMemberReliability(
  tasks: ReliabilityTask[],
  memberId: string
): MemberReliability {
  const today = todayISO();
  const mine = tasks.filter((t) => t.assignee_id === memberId);

  const overdueCount = mine.filter(
    (t) => t.status !== "Done" && t.due_date != null && t.due_date < today
  ).length;

  let onTimeCount = 0;
  let lateCount = 0;
  for (const t of mine) {
    if (t.status !== "Done" || !t.due_date || !t.completed_at) continue;
    const completedDate = t.completed_at.slice(0, 10);
    if (completedDate <= t.due_date) onTimeCount++;
    else lateCount++;
  }

  const totalWithDeadline = onTimeCount + lateCount;
  const onTimeRate = totalWithDeadline > 0 ? Math.round((onTimeCount / totalWithDeadline) * 100) : null;

  return { overdueCount, onTimeCount, lateCount, onTimeRate };
}
