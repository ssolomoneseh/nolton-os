"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { updateProfileRole, setProfileActive, updateProfileDepartment } from "@/lib/actions/team";
import { ConfirmModal } from "@/components/ConfirmModal";
import type { Department, Profile, Role } from "@/lib/types";

export function AdminMemberControls({
  member,
  isSelf,
  departments,
}: {
  member: Profile;
  isSelf: boolean;
  departments: Department[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function handleRoleChange(role: Role) {
    startTransition(async () => {
      await updateProfileRole(member.id, role);
      router.refresh();
    });
  }

  function handleDepartmentChange(departmentId: string) {
    startTransition(async () => {
      await updateProfileDepartment(member.id, departmentId || null);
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
    <div className="space-y-2 mt-3 pt-3 border-t border-evergreen/10">
      <select
        className="input !py-1 !text-xs"
        value={member.department_id ?? ""}
        disabled={pending}
        onChange={(e) => handleDepartmentChange(e.target.value)}
      >
        <option value="">— No department —</option>
        {departments.map((d) => (
          <option key={d.id} value={d.id}>{d.name}</option>
        ))}
      </select>
      <div className="flex items-center gap-2">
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
    </div>
  );
}
