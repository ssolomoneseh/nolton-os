"use client";

import { useRouter } from "next/navigation";
import { deleteNote } from "@/lib/actions/notes";
import { NoteFormModal } from "@/components/notes/NoteFormModal";
import { ConfirmModal } from "@/components/ConfirmModal";
import { Badge } from "@/components/ui";
import { formatDate } from "@/lib/dates";
import { TrashIcon } from "@/components/icons";
import type { Note } from "@/lib/types";

const CATEGORY_COLOR: Record<string, "neutral" | "gold" | "green" | "red" | "amber" | "evergreen"> = {
  SOP: "evergreen",
  Note: "neutral",
  "Meeting notes": "amber",
  Template: "gold",
  "Client intel": "red",
};

export function NoteCard({
  note,
  authorName,
  canEdit,
  isAdmin,
}: {
  note: Note;
  authorName: string;
  canEdit: boolean;
  isAdmin: boolean;
}) {
  const router = useRouter();

  return (
    <details className="card p-5 group">
      <summary className="cursor-pointer select-none list-none">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-heading font-medium text-evergreen-dark truncate">{note.title}</p>
            <p className="text-xs text-evergreen-dark/50 mt-0.5">
              {authorName} · Updated {formatDate(note.updated_at)}
            </p>
          </div>
          <Badge color={CATEGORY_COLOR[note.category] ?? "neutral"}>{note.category}</Badge>
        </div>
      </summary>
      <div className="mt-3 pt-3 border-t border-evergreen/10">
        <p className="text-sm text-evergreen-dark/80 whitespace-pre-wrap">{note.body || "No content yet."}</p>
        {canEdit && (
          <div className="flex items-center gap-3 mt-4">
            <NoteFormModal
              note={note}
              isAdmin={isAdmin}
              trigger={(open) => (
                <button onClick={open} className="text-xs text-evergreen-dark/60 hover:text-evergreen-dark">
                  Edit
                </button>
              )}
            />
            <ConfirmModal
              title="Delete this note?"
              description={`"${note.title}" will be permanently removed.`}
              confirmLabel="Delete"
              onConfirm={async () => {
                await deleteNote(note.id);
                router.refresh();
              }}
              trigger={(open) => (
                <button onClick={open} className="text-xs text-red-600 hover:underline flex items-center gap-1">
                  <TrashIcon className="w-3.5 h-3.5" />
                  Delete
                </button>
              )}
            />
          </div>
        )}
      </div>
    </details>
  );
}
