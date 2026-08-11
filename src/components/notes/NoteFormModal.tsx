"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { createNote, updateNote } from "@/lib/actions/notes";
import type { Note, NoteCategory } from "@/lib/types";
import { XIcon, PlusIcon } from "@/components/icons";

function categoriesFor(isAdmin: boolean): NoteCategory[] {
  const base: NoteCategory[] = ["SOP", "Note", "Meeting notes", "Template"];
  return isAdmin ? [...base, "Client intel"] : base;
}

// `trigger` is optional: NoteCard (already a Client Component) passes a
// custom "Edit" trigger, but a Server Component page can't pass a function
// prop at all — so when trigger is omitted, this renders a default "New
// note" button internally instead. See ProjectFormModal for the full story.
export function NoteFormModal({
  trigger,
  isAdmin,
  note,
}: {
  trigger?: (open: () => void) => ReactNode;
  isAdmin: boolean;
  note?: Note;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [title, setTitle] = useState(note?.title ?? "");
  const [category, setCategory] = useState<NoteCategory>(note?.category ?? "Note");
  const [body, setBody] = useState(note?.body ?? "");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!title.trim()) {
      setError("Title is required.");
      return;
    }
    setLoading(true);

    const payload = { title: title.trim(), category, body };
    const result = note ? await updateNote(note.id, payload) : await createNote(payload);

    setLoading(false);
    if (result.error) {
      setError(result.error);
      return;
    }

    setOpen(false);
    if (!note) {
      setTitle("");
      setBody("");
      setCategory("Note");
    }
    router.refresh();
  }

  return (
    <>
      {trigger ? (
        trigger(() => setOpen(true))
      ) : (
        <button onClick={() => setOpen(true)} className="btn-gold">
          <PlusIcon className="w-4 h-4" />
          New note
        </button>
      )}
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-evergreen-dark/40 backdrop-blur-sm px-4 py-8 overflow-y-auto">
          <div className="card w-full max-w-xl p-6 my-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-heading font-semibold text-evergreen-dark">
                {note ? "Edit note" : "New note"}
              </h3>
              <button onClick={() => setOpen(false)} className="text-evergreen-dark/40 hover:text-evergreen-dark">
                <XIcon className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2">
                  {error}
                </div>
              )}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <label className="label">Title</label>
                  <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} required />
                </div>
                <div>
                  <label className="label">Category</label>
                  <select className="input" value={category} onChange={(e) => setCategory(e.target.value as NoteCategory)}>
                    {categoriesFor(isAdmin).map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="label">Body</label>
                <textarea
                  className="input min-h-[200px] font-mono text-xs"
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Markdown supported"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" className="btn-secondary" onClick={() => setOpen(false)} disabled={loading}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={loading}>
                  {loading ? "Saving…" : note ? "Save changes" : "Create note"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
