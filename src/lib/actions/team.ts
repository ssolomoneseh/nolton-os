"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentProfile } from "@/lib/data/profile";
import type { Role } from "@/lib/types";

export interface ActionResult {
  error?: string;
}

export async function inviteTeamMember(input: {
  email: string;
  full_name: string;
  role: Role;
  title: string | null;
}): Promise<ActionResult> {
  const profile = await getCurrentProfile();
  if (profile.role !== "admin") return { error: "Only admins can invite team members." };

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const admin = createAdminClient();

  const { data, error } = await admin.auth.admin.inviteUserByEmail(input.email, {
    redirectTo: `${siteUrl}/auth/callback`,
    data: { full_name: input.full_name, role: input.role },
  });

  if (error) return { error: error.message };

  if (data.user && input.title) {
    await admin.from("profiles").update({ title: input.title }).eq("id", data.user.id);
  }

  revalidatePath("/team");
  return {};
}

export async function updateProfileRole(userId: string, role: Role): Promise<ActionResult> {
  const profile = await getCurrentProfile();
  if (profile.role !== "admin") return { error: "Only admins can change roles." };

  const supabase = createClient();
  const { error } = await supabase.from("profiles").update({ role }).eq("id", userId);
  if (error) return { error: error.message };

  revalidatePath("/team");
  return {};
}

export async function updateProfileDepartment(
  userId: string,
  departmentId: string | null
): Promise<ActionResult> {
  const profile = await getCurrentProfile();
  if (profile.role !== "admin") return { error: "Only admins can assign departments." };

  const supabase = createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ department_id: departmentId })
    .eq("id", userId);
  if (error) return { error: error.message };

  revalidatePath("/team");
  return {};
}

export async function setProfileActive(userId: string, active: boolean): Promise<ActionResult> {
  const profile = await getCurrentProfile();
  if (profile.role !== "admin") return { error: "Only admins can deactivate accounts." };
  if (userId === profile.id && !active) return { error: "You can't deactivate your own account." };

  const supabase = createClient();
  const { error } = await supabase.from("profiles").update({ active }).eq("id", userId);
  if (error) return { error: error.message };

  revalidatePath("/team");
  return {};
}

export async function updateOwnProfile(input: {
  title: string | null;
  focus_areas: string[];
}): Promise<ActionResult> {
  const profile = await getCurrentProfile();
  const supabase = createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ title: input.title, focus_areas: input.focus_areas })
    .eq("id", profile.id);
  if (error) return { error: error.message };

  revalidatePath("/team");
  return {};
}
