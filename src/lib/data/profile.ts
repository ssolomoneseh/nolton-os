import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";

// Fetches the signed-in user's profile row. Redirects to /login if there is
// no session (should already be caught by middleware, this is defense in depth).
//
// A signed-in user with no profiles row at all is a Vuka Accelerator learner
// (they get a vuka_participants row instead — see 0002_vuka.sql) rather than
// an orphaned account, so they're sent to their own dashboard instead of back
// to /login — redirecting to /login here would loop, since middleware sends
// any signed-in user away from /login right back to "/".
export async function getCurrentProfile(): Promise<Profile> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (error) redirect("/login");
  if (!profile) redirect("/vuka");
  if (!profile.active) redirect("/login");

  return profile as Profile;
}

export async function requireAdmin(): Promise<Profile> {
  const profile = await getCurrentProfile();
  if (profile.role !== "admin") redirect("/");
  return profile;
}
