"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/data/profile";
import { computePriority } from "@/lib/priority";
import type { TaskStatus } from "@/lib/types";

export interface ActionResult {
  error?: string;
}

const STATUS_CYCLE: TaskStatus[] = ["To Do", "In Progress", "Done"];

export async function createTask(input: {
  project_id: string;
  title: string;
  description: string | null;
  assignee_id: string | null;
  due_date: string | null;
  workstream: string | null;
  is_deliverable: boolean;
}): Promise<ActionResult> {
  const profile = await getCurrentProfile();
  const supabase = createClient();

  const { error } = await supabase.from("tasks").insert({
    ...input,
    priority: computePriority(input.due_date),
    status: "To Do" as TaskStatus,
    created_by: profile.id,
  });

  if (error) return { error: error.message };

  revalidatePath(`/projects/${input.project_id}`);
  revalidatePath("/tasks");
  revalidatePath("/");
  return {};
}

export async function updateTask(
  taskId: string,
  projectId: string,
  input: {
    title: string;
    description: string | null;
    assignee_id: string | null;
    due_date: string | null;
    workstream: string | null;
    is_deliverable: boolean;
  }
): Promise<ActionResult> {
  const supabase = createClient();
  const { error } = await supabase
    .from("tasks")
    .update({ ...input, priority: computePriority(input.due_date), updated_at: new Date().toISOString() })
    .eq("id", taskId);

  if (error) return { error: error.message };

  revalidatePath(`/projects/${projectId}`);
  revalidatePath("/tasks");
  revalidatePath("/");
  return {};
}

// Shared by the status-cycle badge and the completion checkbox. Stamps
// completed_at when a task lands on "Done" (and clears it if it's moved
// back off "Done"), so admins can later tell whether it finished on time.
async function setTaskStatus(taskId: string, projectId: string, status: TaskStatus): Promise<ActionResult> {
  const supabase = createClient();
  const { error } = await supabase
    .from("tasks")
    .update({
      status,
      completed_at: status === "Done" ? new Date().toISOString() : null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", taskId);

  if (error) return { error: error.message };

  revalidatePath(`/projects/${projectId}`);
  revalidatePath("/tasks");
  revalidatePath("/team");
  revalidatePath("/");
  return {};
}

export async function cycleTaskStatus(
  taskId: string,
  projectId: string,
  currentStatus: TaskStatus
): Promise<ActionResult> {
  const nextStatus =
    STATUS_CYCLE[(STATUS_CYCLE.indexOf(currentStatus) + 1) % STATUS_CYCLE.length];
  return setTaskStatus(taskId, projectId, nextStatus);
}

export async function toggleTaskDone(
  taskId: string,
  projectId: string,
  currentStatus: TaskStatus
): Promise<ActionResult> {
  return setTaskStatus(taskId, projectId, currentStatus === "Done" ? "To Do" : "Done");
}

export async function deleteTask(taskId: string, projectId: string): Promise<ActionResult> {
  const profile = await getCurrentProfile();
  if (profile.role !== "admin") return { error: "Only admins can delete tasks." };

  const supabase = createClient();
  const { error } = await supabase.from("tasks").delete().eq("id", taskId);
  if (error) return { error: error.message };

  revalidatePath(`/projects/${projectId}`);
  revalidatePath("/tasks");
  revalidatePath("/");
  return {};
}
