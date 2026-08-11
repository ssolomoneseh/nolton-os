"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createModule, updateModule } from "@/lib/actions/vuka";
import { XIcon, PlusIcon } from "@/components/icons";
import type { VukaModule } from "@/lib/types";

export function ModuleFormModal({ module: mod, orderIndex }: { module?: VukaModule; orderIndex?: number }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState(mod?.title ?? "");
  const [description, setDescription] = useState(mod?.description ?? "");
  const [resourceUrl, setResourceUrl] = useState(mod?.resource_url ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const input = {
      title: title.trim(),
      description: description.trim() || null,
      resource_url: resourceUrl.trim() || null,
      order_index: mod?.order_index ?? orderIndex ?? 0,
    };

    const result = mod ? await updateModule(mod.id, input) : await createModule(input);
    setLoading(false);

    if (result.error) {
      setError(result.error);
      return;
    }

    setOpen(false);
    router.refresh();
  }

  return (
    <>
      <button onClick={() => setOpen(true)} className={mod ? "btn-secondary !py-1 !px-3 text-xs" : "btn-gold"}>
        {mod ? (
          "Edit"
        ) : (
          <>
            <PlusIcon className="w-4 h-4" />
            New module
          </>
        )}
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-evergreen-dark/40 backdrop-blur-sm px-4">
          <div className="card w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-heading font-semibold text-evergreen-dark">
                {mod ? "Edit module" : "New module"}
              </h3>
              <button onClick={() => setOpen(false)} className="text-evergreen-dark/40 hover:text-evergreen-dark">
                <XIcon className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2">{error}</div>
              )}
              <div>
                <label className="label">Title</label>
                <input required className="input" value={title} onChange={(e) => setTitle(e.target.value)} />
              </div>
              <div>
                <label className="label">Description</label>
                <textarea rows={3} className="input" value={description} onChange={(e) => setDescription(e.target.value)} />
              </div>
              <div>
                <label className="label">Resource link (optional)</label>
                <input
                  className="input"
                  value={resourceUrl}
                  onChange={(e) => setResourceUrl(e.target.value)}
                  placeholder="Slides, reading, recording…"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" className="btn-secondary" onClick={() => setOpen(false)} disabled={loading}>
                  Close
                </button>
                <button type="submit" className="btn-primary" disabled={loading}>
                  {loading ? "Saving…" : mod ? "Save changes" : "Create module"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
