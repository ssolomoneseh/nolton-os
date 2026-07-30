import { getCurrentProfile } from "@/lib/data/profile";
import { Shell } from "@/components/Shell";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profile = await getCurrentProfile();

  return <Shell profile={profile}>{children}</Shell>;
}
