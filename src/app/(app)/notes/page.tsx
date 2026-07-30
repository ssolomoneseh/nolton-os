import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/data/profile";
import { ErrorState, EmptyState } from "@/components/ui";
import { NoteFormModal } from "@/components/notes/NoteFormModal";
import { NoteCard } from "@/components/notes/NoteCard";
import { PlusIcon, SearchIcon } from "@/components/icons";
import type { Note, NoteCategory, Profile } from "@/lib/types";

export const dynamic = "force-dynamic";

const CATEGORIES: NoteCategory[] = ["SOP", "Note", "Meeting notes", "Template", "Client intel"];

export default async function NotesPage({
  searchParams,
}: {
  searchParams: { q?: string; category?: string };
}) {
  const profile = await getCurrentProfile();
  const supabase = createClient();
  const isAdmin = profile.role === "admin";

  let query = supabase.from("notes").select("*").order("updated_at", { ascending: false });

  if (searchParams.category) {
    query = query.eq("category", searchParams.category);
  }
  if (searchParams.q) {
    const q = searchParams.q.replace(/[%_]/g, "");
    query = query.or(`title.ilike.%${q}%,body.ilike.%${q}%`);
  }

  const [{ data: notes, error }, { data: team }] = await Promise.all([
    query,
    supabase.from("profiles").select("*"),
  ]);

  if (error) return <ErrorState message={error.message} />;

  const allNotes = (notes ?? []) as Note[];
  const profileMap = new Map(((team ?? []) as Profile[]).map((p) => [p.id, p]));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-heading font-semibold text-evergreen-dark">Notes & SOPs</h1>
          <p className="text-sm text-evergreen-dark/60 mt-1">
            Shared knowledge — processes, meeting notes, templates, and client intel.
          </p>
        </div>
        <NoteFormModal
          isAdmin={isAdmin}
          trigger={(open) => (
            <button onClick={open} className="btn-gold">
              <PlusIcon className="w-4 h-4" />
              New note
            </button>
          )}
        />
      </div>

      <form className="flex gap-3 flex-wrap items-center" action="/notes" method="GET">
        <div className="relative flex-1 min-w-[200px]">
          <SearchIcon className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-evergreen-dark/30" />
          <input
            type="text"
            name="q"
            defaultValue={searchParams.q}
            placeholder="Search notes…"
            className="input !pl-9"
          />
        </div>
        <select name="category" defaultValue={searchParams.category ?? ""} className="input !w-auto">
          <option value="">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <button type="submit" className="btn-secondary">
          Filter
        </button>
        {(searchParams.q || searchParams.category) && (
          <Link href="/notes" className="text-xs text-evergreen-dark/50 hover:text-evergreen-dark">
            Clear
          </Link>
        )}
      </form>

      {allNotes.length === 0 ? (
        <EmptyState
          title="No notes found"
          description={searchParams.q || searchParams.category ? "Try a different search or filter." : "Add your first SOP or note."}
        />
      ) : (
        <div className="space-y-3">
          {allNotes.map((n) => {
            const author = profileMap.get(n.author_id);
            const canEdit = isAdmin || n.author_id === profile.id;
            return (
              <NoteCard
                key={n.id}
                note={n}
                authorName={author?.full_name ?? "Unknown"}
                canEdit={canEdit}
                isAdmin={isAdmin}
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
