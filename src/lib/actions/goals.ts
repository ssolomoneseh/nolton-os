"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/data/profile";

export interface ActionResult {
  error?: string;
}

export async function createGoal(input: {
  title: string;
  metric_unit: string;
  target: number;
  current_value: number;
  quarter: string;
  owner_id: string | null;
}): Promise<ActionResult> {
  const profile = await getCurrentProfile();
  if (profile.role !== "admin") return { error: "Only admins can create goals." };

  const supabase = createClient();
  const { error } = await supabase.from("goals").insert({ ...input, created_by: profile.id });
  if (error) return { error: error.message };

  revalidatePath("/goals");
  return {};
}

export async function updateGoalValue(goalId: string, current_value: number): Promise<ActionResult> {
  const supabase = createClient();
  const { error } = await supabase.from("goals").update({ current_value }).eq("id", goalId);
  if (error) return { error: error.message };

  revalidatePath("/goals");
  return {};
}

export async function deleteGoal(goalId: string): Promise<ActionResult> {
  const profile = await getCurrentProfile();
  if (profile.role !== "admin") return { error: "Only admins can delete goals." };

  const supabase = createClient();
  const { error } = await supabase.from("goals").delete().eq("id", goalId);
  if (error) return { error: error.message };

  revalidatePath("/goals");
  return {};
}
