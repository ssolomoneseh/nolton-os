import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/data/profile";
import { extractTextFromFile } from "@/lib/workplan/extract-text";
import { extractActivitiesWithClaude } from "@/lib/workplan/extract-activities";

export const runtime = "nodejs";

const MAX_FILE_BYTES = 20 * 1024 * 1024;

export async function POST(request: NextRequest) {
  const profile = await getCurrentProfile();
  const supabase = createClient();

  const formData = await request.formData();
  const file = formData.get("file");
  const projectId = formData.get("project_id");

  if (!(file instanceof File) || typeof projectId !== "string" || !projectId) {
    return NextResponse.json({ error: "Missing file or project." }, { status: 400 });
  }

  const { data: project } = await supabase
    .from("projects")
    .select("id, lead_id")
    .eq("id", projectId)
    .single();

  if (!project) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  const canUpload = profile.role === "admin" || project.lead_id === profile.id;
  if (!canUpload) {
    return NextResponse.json(
      { error: "Only admins or the project lead can upload workplans." },
      { status: 403 }
    );
  }

  if (file.size > MAX_FILE_BYTES) {
    return NextResponse.json({ error: "File is too large (max 20MB)." }, { status: 400 });
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  const storagePath = `${projectId}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.\-_]/g, "_")}`;

  const { error: uploadError } = await supabase.storage
    .from("workplans")
    .upload(storagePath, buffer, {
      contentType: file.type || "application/octet-stream",
      upsert: false,
    });

  if (uploadError) {
    return NextResponse.json({ error: `Upload failed: ${uploadError.message}` }, { status: 500 });
  }

  try {
    const text = await extractTextFromFile(buffer, file.name);
    const activities = await extractActivitiesWithClaude(text);

    return NextResponse.json({
      activities,
      storage_path: storagePath,
      file_name: file.name,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to process the workplan.";
    return NextResponse.json({ error: message, storage_path: storagePath, file_name: file.name }, { status: 422 });
  }
}
