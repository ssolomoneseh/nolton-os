import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/data/profile";
import { WorkplanUploader } from "@/components/projects/WorkplanUploader";
import type { Profile, Project } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function WorkplanUploadPage({ params }: { params: { id: string } }) {
  const profile = await getCurrentProfile();
  const supabase = createClient();

  const { data: project } = await supabase
    .from("projects")
    .select("*")
    .eq("id", params.id)
    .single();

  if (!project) notFound();

  const canUpload = profile.role === "admin" || (project as Project).lead_id === profile.id;
  if (!canUpload) redirect(`/projects/${params.id}`);

  const [{ data: team }, { count: existingTaskCount }] = await Promise.all([
    supabase.from("profiles").select("*").eq("active", true).order("full_name"),
    supabase.from("tasks").select("id", { count: "exact", head: true }).eq("project_id", params.id),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <Link href={`/projects/${params.id}`} className="text-xs text-evergreen-dark/50 hover:text-evergreen-dark">
          ← {(project as Project).name}
        </Link>
        <h1 className="text-2xl font-heading font-semibold text-evergreen-dark mt-2">Upload workplan</h1>
        <p className="text-sm text-evergreen-dark/60 mt-1">
          Upload the client's Word, Excel, CSV, or PDF workplan. Claude will read it and propose tasks for
          you to review before anything is created.
        </p>
      </div>

      <WorkplanUploader
        projectId={params.id}
        team={(team ?? []) as Profile[]}
        hasExistingTasks={(existingTaskCount ?? 0) > 0}
      />
    </div>
  );
}
