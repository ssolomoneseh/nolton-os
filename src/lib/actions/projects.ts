"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/data/profile";
import type { Currency, ProjectStatus } from "@/lib/types";

export interface ActionResult {
  error?: string;
  projectId?: string;
}

export async function createProject(input: {
  name: string;
  client: string;
  status: ProjectStatus;
  lead_id: string | null;
  member_ids: string[];
  start_date: string | null;
  end_date: string | null;
  description: string | null;
  department_id: string | null;
  contract_value: number | null;
  currency: Currency | null;
}): Promise<ActionResult> {
  const profile = await getCurrentProfile();
  if (profile.role !== "admin") return { error: "Only admins can create projects." };

  const supabase = createClient();
  const { data: project, error } = await supabase
    .from("projects")
    .insert({
      name: input.name,
      client: input.client,
      status: input.status,
      lead_id: input.lead_id,
      start_date: input.start_date,
      end_date: input.end_date,
      description: input.description,
      department_id: input.department_id,
      created_by: profile.id,
    })
    .select("id")
    .single();

  if (error || !project) return { error: error?.message ?? "Could not create project." };

  const memberIds = new Set(input.member_ids);
  if (input.lead_id) memberIds.add(input.lead_id);

  if (memberIds.size > 0) {
    await supabase
      .from("project_members")
      .insert(Array.from(memberIds).map((user_id) => ({ project_id: project.id, user_id })));
  }

  if (input.contract_value != null || input.currency) {
    await supabase.from("project_financials").insert({
      project_id: project.id,
      contract_value: input.contract_value,
      currency: input.currency,
    });
  }

  revalidatePath("/projects");
  revalidatePath("/");
  return { projectId: project.id };
}

export async function updateProject(
  projectId: string,
  input: {
    name: string;
    client: string;
    status: ProjectStatus;
    lead_id: string | null;
    member_ids: string[];
    start_date: string | null;
    end_date: string | null;
    description: string | null;
    department_id: string | null;
    contract_value: number | null;
    currency: Currency | null;
  }
): Promise<ActionResult> {
  const profile = await getCurrentProfile();
  if (profile.role !== "admin") return { error: "Only admins can edit projects." };

  const supabase = createClient();
  const { error } = await supabase
    .from("projects")
    .update({
      name: input.name,
      client: input.client,
      status: input.status,
      lead_id: input.lead_id,
      start_date: input.start_date,
      end_date: input.end_date,
      description: input.description,
      department_id: input.department_id,
      updated_at: new Date().toISOString(),
    })
    .eq("id", projectId);

  if (error) return { error: error.message };

  const memberIds = new Set(input.member_ids);
  if (input.lead_id) memberIds.add(input.lead_id);

  await supabase.from("project_members").delete().eq("project_id", projectId);
  if (memberIds.size > 0) {
    await supabase
      .from("project_members")
      .insert(Array.from(memberIds).map((user_id) => ({ project_id: projectId, user_id })));
  }

  await supabase.from("project_financials").upsert({
    project_id: projectId,
    contract_value: input.contract_value,
    currency: input.currency,
    updated_at: new Date().toISOString(),
  });

  revalidatePath("/projects");
  revalidatePath(`/projects/${projectId}`);
  revalidatePath("/");
  return { projectId };
}

export async function deleteProject(projectId: string): Promise<ActionResult> {
  const profile = await getCurrentProfile();
  if (profile.role !== "admin") return { error: "Only admins can delete projects." };

  const supabase = createClient();
  const { error } = await supabase.from("projects").delete().eq("id", projectId);
  if (error) return { error: error.message };

  revalidatePath("/projects");
  revalidatePath("/");
  return {};
}
