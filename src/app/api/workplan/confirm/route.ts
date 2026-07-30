import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/data/profile";
import type { TaskPriority } from "@/lib/types";

export const runtime = "nodejs";

interface ConfirmedActivity {
  workstream: string | null;
  activity_title: string;
  description: string | null;
  assignee_id: string | null;
  start_date: string | null;
  due_date: string | null;
  deliverable: boolean;
  priority: TaskPriority;
}

interface ConfirmBody {
  project_id: string;
  storage_path: string;
  file_name: string;
  mode: "add" | "replace_unstarted";
  activities: ConfirmedActivity[];
}

export async function POST(request: NextRequest) {
  const profile = await getCurrentProfile();
  const supabase = createClient();

  const body = (await request.json()) as ConfirmBody;
  const { project_id, storage_path, file_name, mode, activities } = body;

  if (!project_id || !storage_path || !file_name || !Array.isArray(activities)) {
    return NextResponse.json({ error: "Malformed request." }, { status: 400 });
  }

  const { data: project } = await supabase
    .from("projects")
    .select("id, lead_id")
    .eq("id", project_id)
    .single();

  if (!project) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  const canImport = profile.role === "admin" || project.lead_id === profile.id;
  if (!canImport) {
    return NextResponse.json(
      { error: "Only admins or the project lead can import workplans." },
      { status: 403 }
    );
  }

  if (mode === "replace_unstarted") {
    // Only ever removes tasks that are still "To Do" — In Progress and Done
    // tasks are never touched, per the workplan re-upload rule.
    const { error: deleteError } = await supabase
      .from("tasks")
      .delete()
      .eq("project_id", project_id)
      .eq("status", "To Do");

    if (deleteError) {
      return NextResponse.json({ error: deleteError.message }, { status: 500 });
    }
  }

  const rows = activities
    .filter((a) => a.activity_title && a.activity_title.trim())
    .map((a) => ({
      project_id,
      title: a.activity_title.trim(),
      description: a.description || null,
      assignee_id: a.assignee_id || null,
      due_date: a.due_date || null,
      priority: a.priority || "Med",
      status: "To Do" as const,
      workstream: a.workstream || null,
      is_deliverable: Boolean(a.deliverable),
      created_by: profile.id,
    }));

  if (rows.length > 0) {
    const { error: insertError } = await supabase.from("tasks").insert(rows);
    if (insertError) {
      return NextResponse.json({ error: insertError.message }, { status: 500 });
    }
  }

  const { error: logError } = await supabase.from("workplan_imports").insert({
    project_id,
    file_name,
    storage_path,
    uploaded_by: profile.id,
    mode,
  });

  if (logError) {
    return NextResponse.json({ error: logError.message }, { status: 500 });
  }

  return NextResponse.json({ created_count: rows.length });
}
