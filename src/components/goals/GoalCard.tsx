"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { updateGoalValue, deleteGoal } from "@/lib/actions/goals";
import { ProgressBar, goalProgressColor } from "@/components/ui";
import { ConfirmModal } from "@/components/ConfirmModal";
import { TrashIcon } from "@/components/icons";
import type { Goal, Profile } from "@/lib/types";

export function GoalCard({
  goal,
  owner,
  canEdit,
  isAdmin,
}: {
  goal: Goal;
  owner: Profile | null;
  canEdit: boolean;
  isAdmin: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [value, setValue] = useState(String(goal.current_value));

  const pct = goal.target > 0 ? Math.round((goal.current_value / goal.target) * 100) : 0;

  function handleSave() {
    const num = Number(value);
    if (Number.isNaN(num)) return;
    startTransition(async () => {
      await updateGoalValue(goal.id, num);
      router.refresh();
    });
  }

  return (
    <div className="card p-5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-heading font-medium text-evergreen-dark truncate">{goal.title}</p>
          <p className="text-xs text-evergreen-dark/50">{owner ? owner.full_name : "Unassigned"}</p>
        </div>
        {isAdmin && (
          <ConfirmModal
            title="Delete this goal?"
            description={`"${goal.title}" will be permanently removed.`}
            confirmLabel="Delete"
            onConfirm={async () => {
              await deleteGoal(goal.id);
              router.refresh();
            }}
            trigger={(open) => (
              <button onClick={open} className="text-evergreen-dark/30 hover:text-red-600">
                <TrashIcon className="w-4 h-4" />
              </button>
            )}
          />
        )}
      </div>

      <div className="mt-4">
        <div className="flex justify-between text-xs text-evergreen-dark/50 mb-1">
          <span>
            {goal.current_value} / {goal.target} {goal.metric_unit}
          </span>
          <span>{pct}%</span>
        </div>
        <ProgressBar value={pct} colorClass={goalProgressColor(pct)} />
      </div>

      {canEdit && (
        <div className="flex items-center gap-2 mt-3">
          <input
            type="number"
            step="0.01"
            className="input !py-1 !text-xs"
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
          <button onClick={handleSave} disabled={pending} className="btn-secondary !py-1 !text-xs shrink-0">
            {pending ? "Saving…" : "Update"}
          </button>
        </div>
      )}
    </div>
  );
}
