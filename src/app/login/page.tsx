"use client";

import { Suspense, useState } from "react";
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

    const [{ data: profile }, { data: participant }] = await Promise.all([
      supabase.from("profiles").select("active").eq("id", signInData.user.id).maybeSingle(),
      supabase.from("vuka_participants").select("active").eq("id", signInData.user.id).maybeSingle(),
    ]);

    if (!profile && !participant) {
      await supabase.auth.signOut();
      setLoading(false);
      setError("We couldn't find an account for this email. Contact your admin.");
      return;
    }

    if ((profile && !profile.active) || (participant && !participant.active)) {
      await supabase.auth.signOut();
      setLoading(false);
      setError("This account has been deactivated. Contact your admin.");
      return;
    }

    setLoading(false);
    const fallback = profile ? "/" : "/vuka";
    const next = params.get("next") || fallback;
    router.replace(next);
    router.refresh();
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
