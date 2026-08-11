import { Badge } from "@/components/ui";
import { formatDateTime } from "@/lib/dates";
import { SubmissionForm } from "@/components/vuka/SubmissionForm";
import type { VukaAssignment, VukaSubmission } from "@/lib/types";

const SUBMISSION_TYPE_LABEL: Record<VukaAssignment["submission_type"], string> = {
  file: "File upload",
  link: "Link",
  text: "Written response",
};

export function AssignmentCard({
  assignment,
  participantId,
  submission,
}: {
  assignment: VukaAssignment;
  participantId: string;
  submission: VukaSubmission | null;
}) {
  const overdue = !submission && new Date(assignment.due_at) < new Date();

  return (
    <div className="card p-5">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="min-w-0">
          <p className="font-heading font-medium text-evergreen-dark">{assignment.title}</p>
          {assignment.description && (
            <p className="text-sm text-evergreen-dark/60 mt-1 whitespace-pre-wrap">{assignment.description}</p>
          )}
        </div>
        <div className="flex flex-col items-end gap-1 shrink-0">
          <Badge color={overdue ? "red" : "neutral"}>{overdue ? "Overdue" : `Due ${formatDateTime(assignment.due_at)}`}</Badge>
          <span className="text-xs text-evergreen-dark/40">
            {SUBMISSION_TYPE_LABEL[assignment.submission_type]} · {assignment.points} pts
          </span>
        </div>
      </div>
      <SubmissionForm assignment={assignment} participantId={participantId} submission={submission} />
    </div>
  );
}
