"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { gradeSubmission } from "@/lib/actions/vuka";

export function GradeForm({
  submissionId,
  points,
  currentGrade,
  currentFeedback,
}: {
  submissionId: string;
  points: number;
  currentGrade: number | null;
  currentFeedback: string | null;
}) {
  const router = useRouter();
  const [grade, setGrade] = useState(currentGrade?.toString() ?? "");
  const [feedback, setFeedback] = useState(currentFeedback ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);

    const result = await gradeSubmission(submissionId, {
      grade: grade === "" ? null : Number(grade),
      feedback: feedback.trim() || null,
    });

    setBusy(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="flex items-start gap-2 flex-wrap">
      {error && <p className="text-xs text-red-600 w-full">{error}</p>}
      <input
        type="number"
        min={0}
        max={points}
        step="0.5"
        placeholder={`/ ${points}`}
        className="input !w-24 !py-1"
        value={grade}
        onChange={(e) => setGrade(e.target.value)}
      />
      <input
        type="text"
        placeholder="Feedback"
        className="input !py-1 flex-1 min-w-[160px]"
        value={feedback}
        onChange={(e) => setFeedback(e.target.value)}
      />
      <button type="submit" disabled={busy} className="btn-secondary !py-1">
        {busy ? "Saving…" : "Save"}
      </button>
    </form>
  );
}
