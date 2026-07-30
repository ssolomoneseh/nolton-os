"use client";

import { useState, type ReactNode } from "react";

interface ConfirmModalProps {
  trigger: (open: () => void) => ReactNode;
  title: string;
  description: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => Promise<void> | void;
}

// Custom confirmation modal for destructive actions — never window.confirm.
export function ConfirmModal({
  trigger,
  title,
  description,
  confirmLabel = "Confirm",
  danger = true,
  onConfirm,
}: ConfirmModalProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleConfirm() {
    setLoading(true);
    try {
      await onConfirm();
      setOpen(false);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      {trigger(() => setOpen(true))}
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-evergreen-dark/40 backdrop-blur-sm px-4">
          <div className="card w-full max-w-sm p-6">
            <h3 className="text-lg font-heading font-semibold text-evergreen-dark">
              {title}
            </h3>
            <p className="text-sm text-evergreen-dark/70 mt-2">{description}</p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                className="btn-secondary"
                onClick={() => setOpen(false)}
                disabled={loading}
              >
                Cancel
              </button>
              <button
                className={danger ? "btn-danger" : "btn-primary"}
                onClick={handleConfirm}
                disabled={loading}
              >
                {loading ? "Working…" : confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
