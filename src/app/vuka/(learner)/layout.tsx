import { getCurrentParticipant } from "@/lib/data/vuka";
import { VukaShell } from "@/components/vuka/VukaShell";

// Route group (learner) keeps this guard scoped to the learner-facing pages
// only — /vuka/admin/* has its own sibling layout with its own guard, so an
// admin visiting /vuka/admin never passes through getCurrentParticipant()
// (which would otherwise redirect them right back to /vuka/admin in a loop).
export default async function VukaLearnerLayout({ children }: { children: React.ReactNode }) {
  const participant = await getCurrentParticipant();

  return <VukaShell participant={participant}>{children}</VukaShell>;
}
