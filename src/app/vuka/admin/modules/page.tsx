import { createClient } from "@/lib/supabase/server";
import { EmptyState } from "@/components/ui";
import { SettingsForm } from "@/components/vuka/SettingsForm";
import { ModuleFormModal } from "@/components/vuka/ModuleFormModal";
import { AssignmentFormModal } from "@/components/vuka/AssignmentFormModal";
import { DeleteVukaItemButton } from "@/components/vuka/DeleteVukaItemButton";
import { formatDateTime } from "@/lib/dates";
import type { VukaAssignment, VukaModule, VukaSettings } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function VukaAdminModulesPage() {
  const supabase = createClient();

  const [{ data: settings }, { data: modules }, { data: assignments }] = await Promise.all([
    supabase.from("vuka_settings").select("*").eq("id", 1).maybeSingle(),
    supabase.from("vuka_modules").select("*").order("order_index"),
    supabase.from("vuka_assignments").select("*").order("due_at"),
  ]);

  const allModules = (modules ?? []) as VukaModule[];
  const allAssignments = (assignments ?? []) as VukaAssignment[];
  const unassigned = allAssignments.filter((a) => !a.module_id);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-heading font-semibold text-evergreen-dark">Program content</h1>
        <p className="text-sm text-evergreen-dark/60 mt-1">Modules, assignments, and the learner dashboard settings.</p>
      </div>

      {settings && <SettingsForm settings={settings as VukaSettings} />}

      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-heading font-semibold text-evergreen-dark">Modules</h2>
          <ModuleFormModal orderIndex={allModules.length} />
        </div>

        {allModules.length === 0 ? (
          <EmptyState title="No modules yet" description="Create a module, then add assignments to it." />
        ) : (
          <div className="space-y-4">
            {allModules.map((m) => {
              const moduleAssignments = allAssignments.filter((a) => a.module_id === m.id);
              return (
                <div key={m.id} className="card p-5">
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div className="min-w-0">
                      <p className="font-heading font-medium text-evergreen-dark">{m.title}</p>
                      {m.description && <p className="text-sm text-evergreen-dark/60 mt-1">{m.description}</p>}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <ModuleFormModal module={m} />
                      <DeleteVukaItemButton kind="module" id={m.id} title={m.title} />
                    </div>
                  </div>

                  <div className="mt-4 space-y-2">
                    {moduleAssignments.map((a) => (
                      <div key={a.id} className="flex items-center justify-between text-sm bg-evergreen/5 rounded-lg px-3 py-2">
                        <span className="truncate pr-3">{a.title}</span>
                        <span className="flex items-center gap-2 shrink-0 text-xs text-evergreen-dark/50">
                          Due {formatDateTime(a.due_at)}
                          <AssignmentFormModal assignment={a} modules={allModules} />
                          <DeleteVukaItemButton kind="assignment" id={a.id} title={a.title} />
                        </span>
                      </div>
                    ))}
                    <AssignmentFormModal modules={allModules} defaultModuleId={m.id} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-heading font-semibold text-evergreen-dark">Standalone assignments</h2>
          <AssignmentFormModal modules={allModules} />
        </div>
        {unassigned.length === 0 ? (
          <p className="text-sm text-evergreen-dark/50">No standalone assignments.</p>
        ) : (
          <div className="card divide-y divide-evergreen/5">
            {unassigned.map((a) => (
              <div key={a.id} className="flex items-center justify-between px-5 py-3">
                <span className="text-sm text-evergreen-dark">{a.title}</span>
                <span className="flex items-center gap-2 text-xs text-evergreen-dark/50">
                  Due {formatDateTime(a.due_at)}
                  <AssignmentFormModal assignment={a} modules={allModules} />
                  <DeleteVukaItemButton kind="assignment" id={a.id} title={a.title} />
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
