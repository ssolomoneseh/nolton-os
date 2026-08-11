import { requireVukaAdmin } from "@/lib/data/vuka";
import { VukaAdminShell } from "@/components/vuka/VukaAdminShell";

export default async function VukaAdminLayout({ children }: { children: React.ReactNode }) {
  const profile = await requireVukaAdmin();

  return <VukaAdminShell profile={profile}>{children}</VukaAdminShell>;
}
