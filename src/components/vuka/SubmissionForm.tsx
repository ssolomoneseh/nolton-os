"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { submitAssignment } from "@/lib/actions/vuka";
import { formatDateTime } from "@/lib/dates";
import { Badge } from "@/components/ui";
import type { VukaAssignment, VukaSubmission } from "@/lib/types";

export function SubmissionForm({
  assignment,
  participantId,
  submission,
}: {
  assignment: VukaAssignment;
  participantId: string;
  submission: VukaSubmission | null;
}) {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [link, setLink] = useState(submission?.content_link ?? "");
  const [text, setText] = useState(submission?.content_text ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isPastDue = new Date(assignment.due_at) < new Date();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);

    try {
      let filePath: string | null = submission?.file_path ?? null;

      if (assignment.submission_type === "file") {
        if (file) {
          const supabase = createClient();
          const path = `${participantId}/${assignment.id}/${file.name}`;
          const { error: uploadError } = await supabase.storage
            .from("vuka-submissions")
            .upload(path, file, { upsert: true });
          if (uploadError) throw new Error(uploadError.message);
          filePath = path;
        } else if (!filePath) {
          throw new Error("Choose a file to upload.");
        }
      }

      const result = await submitAssignment({
        assignment_id: assignment.id,
        content_link: assignment.submission_type === "link" ? link.trim() : null,
        content_text: assignment.submission_type === "text" ? text.trim() : null,
        file_path: assignment.submission_type === "file" ? filePath : null,
      });

      if (result.error) throw new Error(result.error);

      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="border-t border-evergreen/10 pt-4 mt-4">
      {submission ? (
        <div className="mb-4 space-y-2">
          <div className="flex items-center gap-2 flex-wrap">
            <Badge color={submission.is_late ? "red" : "green"}>
              {submission.is_late ? "Submitted late" : "Submitted"}
            </Badge>
            <span className="text-xs text-evergreen-dark/50">{formatDateTime(submission.submitted_at)}</span>
            {submission.grade !== null && (
              <Badge color="gold">
                {submission.grade}/{assignment.points}
              </Badge>
            )}
          </div>
          {submission.feedback && (
            <p className="text-sm text-evergreen-dark/70 bg-evergreen/5 rounded-lg px-3 py-2">
              <span className="font-medium">Feedback: </span>
              {submission.feedback}
            </p>
          )}
          <p className="text-xs text-evergreen-dark/50">You can resubmit below to replace this.</p>
        </div>
      ) : (
        isPastDue && (
          <p className="text-xs text-red-600 font-medium mb-3">
            This assignment is past due — you can still submit, but it will be marked late.
          </p>
        )
      )}

      <form onSubmit={handleSubmit} className="space-y-3">
        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2">{error}</div>
        )}

        {assignment.submission_type === "file" && (
          <input
            type="file"
            className="input"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
        )}
        {assignment.submission_type === "link" && (
          <input
            type="url"
            required
            placeholder="https://…"
            className="input"
            value={link}
            onChange={(e) => setLink(e.target.value)}
          />
        )}
        {assignment.submission_type === "text" && (
          <textarea
            required
            rows={4}
            className="input"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        )}

        <button type="submit" disabled={busy} className="btn-gold">
          {busy ? "Submitting…" : submission ? "Resubmit" : "Submit"}
        </button>
      </form>
    </div>
  );
}
