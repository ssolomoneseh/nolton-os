"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/data/profile";

export interface ActionResult {
  error?: string;
}

export async function createDepartment(name: string): Promise<ActionResult> {
  const profile = await getCurrentProfile();
  if (profile.role !== "admin") return { error: "Only admins can manage departments." };
  if (!name.trim()) return { error: "Name is required." };

  const supabase = createClient();
  const { error } = await supabase.from("departments").insert({ name: name.trim() });
  if (error) return { error: error.message };

  revalidatePath("/team");
  revalidatePath("/projects");
  return {};
}

export async function renameDepartment(id: string, name: string): Promise<ActionResult> {
  const profile = await getCurrentProfile();
  if (profile.role !== "admin") return { error: "Only admins can manage departments." };
  if (!name.trim()) return { error: "Name is required." };

  const supabase = createClient();
  const { error } = await supabase.from("departments").update({ name: name.trim() }).eq("id", id);
  if (error) return { error: error.message };

  revalidatePath("/team");
  revalidatePath("/projects");
  return {};
}

export async function deleteDepartment(id: string): Promise<ActionResult> {
  const profile = await getCurrentProfile();
  if (profile.role !== "admin") return { error: "Only admins can manage departments." };

  const supabase = createClient();
  const { error } = await supabase.from("departments").delete().eq("id", id);
  if (error) return { error: error.message };

  revalidatePath("/team");
  revalidatePath("/projects");
  return {};
}
