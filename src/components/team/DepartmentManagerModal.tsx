"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createDepartment, renameDepartment, deleteDepartment } from "@/lib/actions/departments";
import { ConfirmModal } from "@/components/ConfirmModal";
import { TrashIcon, PlusIcon, XIcon } from "@/components/icons";
import type { Department } from "@/lib/types";

export function DepartmentManagerModal({ departments }: { departments: Department[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const [names, setNames] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState<string | null>(null);

  function nameFor(d: Department) {
    return names[d.id] ?? d.name;
  }

  async function handleAdd() {
    if (!newName.trim()) return;
    setLoading("new");
    setError(null);
    const result = await createDepartment(newName.trim());
    setLoading(null);
    if (result.error) {
      setError(result.error);
      return;
    }
    setNewName("");
    router.refresh();
  }

  async function handleRename(d: Department) {
    const value = nameFor(d);
    if (value.trim() === d.name) return;
    setLoading(d.id);
    setError(null);
    const result = await renameDepartment(d.id, value);
    setLoading(null);
    if (result.error) {
      setError(result.error);
      return;
    }
    router.refresh();
  }

  return (
    <>
      <button onClick={() => setOpen(true)} className="text-xs text-evergreen-dark/50 hover:text-evergreen-dark underline">
        Manage departments
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-evergreen-dark/40 backdrop-blur-sm px-4">
          <div className="card w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-heading font-semibold text-evergreen-dark">Departments</h3>
              <button onClick={() => setOpen(false)} className="text-evergreen-dark/40 hover:text-evergreen-dark">
                <XIcon className="w-5 h-5" />
              </button>
            </div>

            {error && (
              <div className="rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2 mb-3">
                {error}
              </div>
            )}

            <div className="space-y-2">
              {departments.map((d) => (
                <div key={d.id} className="flex items-center gap-2">
                  <input
                    className="input !py-1.5"
                    value={nameFor(d)}
                    onChange={(e) => setNames((prev) => ({ ...prev, [d.id]: e.target.value }))}
                    onBlur={() => handleRename(d)}
                    disabled={loading === d.id}
                  />
                  <ConfirmModal
                    title={`Delete "${d.name}"?`}
                    description="Anyone or any project currently assigned to this department will just show as unassigned — nothing else is affected."
                    confirmLabel="Delete"
                    onConfirm={async () => {
                      await deleteDepartment(d.id);
                      router.refresh();
                    }}
                    trigger={(open) => (
                      <button onClick={open} className="text-evergreen-dark/30 hover:text-red-600 shrink-0">
                        <TrashIcon className="w-4 h-4" />
                      </button>
                    )}
                  />
                </div>
              ))}
            </div>

            <div className="flex items-center gap-2 mt-4 pt-4 border-t border-evergreen/10">
              <input
                className="input !py-1.5"
                placeholder="New department name"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
              />
              <button onClick={handleAdd} disabled={loading === "new" || !newName.trim()} className="btn-secondary shrink-0 !py-1.5">
                <PlusIcon className="w-4 h-4" />
                Add
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
