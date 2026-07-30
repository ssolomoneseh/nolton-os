"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { updateProfileRole, setProfileActive } from "@/lib/actions/team";
import { ConfirmModal } from "@/components/ConfirmModal";
import type { Profile, Role } from "@/lib/types";

export function AdminMemberControls({ member, isSelf }: { member: Profile; isSelf: boolean }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function handleRoleChange(role: Role) {
    startTransition(async () => {
      await updateProfileRole(member.id, role);
      router.refresh();
    });
  }

  async function handleDeactivate() {
    await setProfileActive(member.id, false);
    router.refresh();
  }

  async function handleReactivate() {
    await setProfileActive(member.id, true);
    router.refresh();
  }

  return (
    <div className="flex items-center gap-2 mt-3 pt-3 border-t border-evergreen/10">
      <select
        className="input !py-1 !text-xs !w-auto"
        value={member.role}
        disabled={pending || isSelf}
        onChange={(e) => handleRoleChange(e.target.value as Role)}
      >
        <option value="member">Team member</option>
        <option value="admin">Admin</option>
      </select>
      {member.active ? (
        <ConfirmModal
          title="Deactivate this account?"
          description={`${member.full_name} will no longer be able to sign in. Their past tasks, notes, and history stay intact.`}
          confirmLabel="Deactivate"
          onConfirm={handleDeactivate}
          trigger={(open) => (
            <button onClick={open} disabled={isSelf} className="text-xs text-red-600 hover:underline disabled:opacity-40 disabled:no-underline">
              Deactivate
            </button>
          )}
        />
      ) : (
        <button onClick={handleReactivate} className="text-xs text-emerald-600 hover:underline">
          Reactivate
        </button>
      )}
    </div>
  );
}
