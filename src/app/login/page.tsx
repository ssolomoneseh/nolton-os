"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [checkingInviteLink, setCheckingInviteLink] = useState(true);

  // Safety net: some Supabase-generated auth emails (e.g. the dashboard's
  // "Reset Password" action) redirect to the project's bare Site URL rather
  // than our dedicated /auth/callback page, landing here instead with the
  // session tokens in the URL hash. Catch that here so those links still
  // work rather than silently dumping the user on a blank sign-in form.
  useEffect(() => {
    const hash = window.location.hash;
    if (!hash || !hash.includes("access_token")) {
      setCheckingInviteLink(false);
      return;
    }

    const hashParams = new URLSearchParams(hash.replace("#", ""));
    const access_token = hashParams.get("access_token");
    const refresh_token = hashParams.get("refresh_token");

    if (!access_token || !refresh_token) {
      setCheckingInviteLink(false);
      return;
    }

    const supabase = createClient();
    supabase.auth.setSession({ access_token, refresh_token }).then(({ error }) => {
      if (error) {
        setError(error.message);
        setCheckingInviteLink(false);
        return;
      }
      router.replace("/accept-invite");
    });
  }, [router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const supabase = createClient();
    const { data: signInData, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setLoading(false);
      setError(
        error.message === "Invalid login credentials"
          ? "That email and password combination doesn't match our records."
          : error.message
      );
      return;
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("active")
      .eq("id", signInData.user.id)
      .single();

    if (!profile?.active) {
      await supabase.auth.signOut();
      setLoading(false);
      setError("This account has been deactivated. Contact your admin.");
      return;
    }

    setLoading(false);
    const next = params.get("next") || "/";
    router.replace(next);
    router.refresh();
  }

  if (checkingInviteLink) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-paper px-4">
        <p className="text-sm text-evergreen-dark/60">Signing you in…</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-paper px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-heading font-semibold text-evergreen">
            Nolton<span className="text-gold">.</span>OS
          </h1>
          <p className="text-sm text-evergreen-dark/60 mt-1">
            Sign in to your workspace
          </p>
        </div>
        <form onSubmit={handleSubmit} className="card p-6 space-y-4">
          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2">
              {error}
            </div>
          )}
          <div>
            <label className="label" htmlFor="email">
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label className="label" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? "Signing in…" : "Sign in"}
          </button>
        </form>
        <p className="text-center text-xs text-evergreen-dark/50 mt-6">
          New to Nolton.OS? Ask your admin for an invite — check your email for
          a link to set your password.
        </p>
      </div>
    </div>
  );
}
