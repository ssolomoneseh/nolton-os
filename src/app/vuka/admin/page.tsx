import Link from "next/link";
import { getAdminOverview } from "@/lib/data/vuka";
import { StatCard, EmptyState, Badge } from "@/components/ui";
import { InviteParticipantsModal } from "@/components/vuka/InviteParticipantsModal";
import { ExportCsvButton } from "@/components/vuka/ExportCsvButton";
import { ParticipantActiveToggle } from "@/components/vuka/ParticipantActiveToggle";
import { formatDateTime } from "@/lib/dates";

export const dynamic = "force-dynamic";

export default async function VukaAdminOverviewPage() {
  const rows = await getAdminOverview();

  const activeCount = rows.filter((r) => r.participant.active).length;
  const atRiskCount = rows.filter((r) => r.atRisk && r.participant.active).length;
  const neverLoggedIn = rows.filter((r) => !r.lastSignInAt).length;
  const avgEngagement = rows.length
    ? Math.round(rows.reduce((sum, r) => sum + r.engagementScore, 0) / rows.length)
    : 0;

  const csvRows = rows.map((r) => [
    r.participant.full_name,
    r.participant.email,
    r.participant.active ? "active" : "deactivated",
    r.lastSignInAt ? formatDateTime(r.lastSignInAt) : "never",
    `${r.sessionsAttended}/${r.sessionsHeld}`,
    `${r.attendancePct}%`,
    r.submittedOnTime,
    r.submittedLate,
    r.missing,
    r.achievementsCount,
    r.engagementScore,
    r.atRisk ? "at risk" : "on track",
  ]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-heading font-semibold text-evergreen-dark">Vuka Accelerator — Overview</h1>
          <p className="text-sm text-evergreen-dark/60 mt-1">Who's active, who's attending, and who's falling behind.</p>
        </div>
        <div className="flex items-center gap-2">
          <ExportCsvButton
            filename="vuka-participants.csv"
            headers={[
              "Name",
              "Email",
              "Status",
              "Last active",
              "Sessions attended",
              "Attendance %",
              "On-time submissions",
              "Late submissions",
              "Missing submissions",
              "Achievements",
              "Engagement score",
              "Flag",
            ]}
            rows={csvRows}
          />
          <InviteParticipantsModal />
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Enrolled" value={rows.length} hint={`${activeCount} active`} />
        <StatCard label="Never logged in" value={neverLoggedIn} accent={neverLoggedIn > 0 ? "gold" : undefined} />
        <StatCard label="At risk" value={atRiskCount} accent={atRiskCount > 0 ? "red" : undefined} />
        <StatCard label="Avg. engagement" value={`${avgEngagement}%`} accent="gold" />
      </div>

      {rows.length === 0 ? (
        <EmptyState
          title="No participants yet"
          description="Invite the 40 accelerator participants to get started."
        />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm min-w-[1000px]">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-evergreen-dark/40 border-b border-evergreen/10">
                <th className="py-2 px-3">Participant</th>
                <th className="py-2 px-3">Last active</th>
                <th className="py-2 px-3">Attendance</th>
                <th className="py-2 px-3">On time</th>
                <th className="py-2 px-3">Late</th>
                <th className="py-2 px-3">Missing</th>
                <th className="py-2 px-3">Badges</th>
                <th className="py-2 px-3">Status</th>
                <th className="py-2 px-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-evergreen/5">
              {rows.map((r) => (
                <tr key={r.participant.id} className={!r.participant.active ? "opacity-50" : ""}>
                  <td className="py-2.5 px-3">
                    <Link href={`/vuka/admin/participants/${r.participant.id}`} className="hover:underline">
                      <p className="font-medium text-evergreen-dark">{r.participant.full_name}</p>
                      <p className="text-xs text-evergreen-dark/50">{r.participant.email}</p>
                    </Link>
                  </td>
                  <td className="py-2.5 px-3 text-evergreen-dark/70">
                    {r.lastSignInAt ? formatDateTime(r.lastSignInAt) : <span className="text-amber-600">Never</span>}
                  </td>
                  <td className="py-2.5 px-3 text-evergreen-dark/70">
                    {r.sessionsAttended}/{r.sessionsHeld} ({r.attendancePct}%)
                  </td>
                  <td className="py-2.5 px-3 text-evergreen-dark/70">{r.submittedOnTime}</td>
                  <td className="py-2.5 px-3 text-evergreen-dark/70">{r.submittedLate}</td>
                  <td className="py-2.5 px-3">
                    {r.missing > 0 ? <span className="text-red-600 font-medium">{r.missing}</span> : "0"}
                  </td>
                  <td className="py-2.5 px-3 text-evergreen-dark/70">{r.achievementsCount}</td>
                  <td className="py-2.5 px-3">
                    {!r.participant.active ? (
                      <Badge color="neutral">Deactivated</Badge>
                    ) : r.atRisk ? (
                      <Badge color="red">At risk</Badge>
                    ) : (
                      <Badge color="green">On track</Badge>
                    )}
                  </td>
                  <td className="py-2.5 px-3">
                    <ParticipantActiveToggle participantId={r.participant.id} active={r.participant.active} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
