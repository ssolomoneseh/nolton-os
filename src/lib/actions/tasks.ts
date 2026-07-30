"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/data/profile";
import type { TaskPriority, TaskStatus } from "@/lib/types";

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
  priority: TaskPriority;
  workstream: string | null;
  is_deliverable: boolean;
}): Promise<ActionResult> {
  const profile = await getCurrentProfile();
  const supabase = createClient();

  const { error } = await supabase.from("tasks").insert({
    ...input,
    status: "To Do" as TaskStatus,
    created_by: profile.id,
  });

  if (error) return { error: error.message };

  revalidatePath(`/projects/${input.project_id}`);
  revalidatePath("/projects/my-tasks");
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
    priority: TaskPriority;
    workstream: string | null;
    is_deliverable: boolean;
  }
): Promise<ActionResult> {
  const supabase = createClient();
  const { error } = await supabase
    .from("tasks")
    .update({ ...input, updated_at: new Date().toISOString() })
    .eq("id", taskId);

  if (error) return { error: error.message };

  revalidatePath(`/projects/${projectId}`);
  revalidatePath("/projects/my-tasks");
  revalidatePath("/");
  return {};
}

export async function cycleTaskStatus(
  taskId: string,
  projectId: string,
  currentStatus: TaskStatus
): Promise<ActionResult> {
  const supabase = createClient();
  const nextStatus =
    STATUS_CYCLE[(STATUS_CYCLE.indexOf(currentStatus) + 1) % STATUS_CYCLE.length];

  const { error } = await supabase
    .from("tasks")
    .update({ status: nextStatus, updated_at: new Date().toISOString() })
    .eq("id", taskId);

  if (error) return { error: error.message };

  revalidatePath(`/projects/${projectId}`);
  revalidatePath("/projects/my-tasks");
  revalidatePath("/");
  return {};
}

export async function deleteTask(taskId: string, projectId: string): Promise<ActionResult> {
  const profile = await getCurrentProfile();
  if (profile.role !== "admin") return { error: "Only admins can delete tasks." };

  const supabase = createClient();
  const { error } = await supabase.from("tasks").delete().eq("id", taskId);
  if (error) return { error: error.message };

  revalidatePath(`/projects/${projectId}`);
  revalidatePath("/projects/my-tasks");
  revalidatePath("/");
  return {};
}
