"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

// Landing point for Supabase invite/recovery email links. Supabase appends
// either a `#access_token=...&refresh_token=...` hash fragment or a
// `?code=...` query param depending on the auth flow — this page handles both.
export default function AuthCallbackPage() {
  return (
    <Suspense>
      <AuthCallbackHandler />
    </Suspense>
  );
}

function AuthCallbackHandler() {
  const router = useRouter();
  const params = useSearchParams();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function run() {
      const supabase = createClient();

      const code = params.get("code");
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) {
          setError(error.message);
          return;
        }
        router.replace("/accept-invite");
        return;
      }

      const hash = new URLSearchParams(window.location.hash.replace("#", ""));
      const access_token = hash.get("access_token");
      const refresh_token = hash.get("refresh_token");

      if (access_token && refresh_token) {
        const { error } = await supabase.auth.setSession({
          access_token,
          refresh_token,
        });
        if (error) {
          setError(error.message);
          return;
        }
        router.replace("/accept-invite");
        return;
      }

      setError("This link is missing or has expired. Ask your admin to resend the invite.");
    }
    run();
  }, [params, router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-paper px-4">
      <div className="card p-6 max-w-sm w-full text-center">
        {error ? (
          <p className="text-sm text-red-600">{error}</p>
        ) : (
          <p className="text-sm text-evergreen-dark/60">Signing you in…</p>
        )}
      </div>
    </div>
  );
}
