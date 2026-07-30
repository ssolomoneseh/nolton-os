import { createClient as createSupabaseClient } from "@supabase/supabase-js";

// Uses the service role key which bypasses RLS entirely.
// Server-only: invite flow, deactivating users, seed script.
// NEVER import this from a client component or expose the key to the browser.
export function createAdminClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );
}
