"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { updateVukaSettings } from "@/lib/actions/vuka";
import type { VukaSettings } from "@/lib/types";

export function SettingsForm({ settings }: { settings: VukaSettings }) {
  const router = useRouter();
  const [programName, setProgramName] = useState(settings.program_name);
  const [introVideoUrl, setIntroVideoUrl] = useState(settings.intro_video_url ?? "");
  const [welcomeMessage, setWelcomeMessage] = useState(settings.welcome_message ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaved(false);
    setBusy(true);

    const result = await updateVukaSettings({
      program_name: programName.trim(),
      intro_video_url: introVideoUrl.trim() || null,
      welcome_message: welcomeMessage.trim() || null,
    });

    setBusy(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    setSaved(true);
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="card p-5 space-y-4">
      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm px-3 py-2">{error}</div>
      )}
      {saved && (
        <div className="rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm px-3 py-2">
          Saved.
        </div>
      )}
      <div>
        <label className="label">Program name</label>
        <input className="input" value={programName} onChange={(e) => setProgramName(e.target.value)} />
      </div>
      <div>
        <label className="label">Intro video URL (YouTube or Vimeo)</label>
        <input
          className="input"
          value={introVideoUrl}
          onChange={(e) => setIntroVideoUrl(e.target.value)}
          placeholder="https://youtu.be/…"
        />
        <p className="text-xs text-evergreen-dark/40 mt-1">
          Shown on every participant's dashboard. Unlisted YouTube/Vimeo links work well and cost nothing to host.
        </p>
      </div>
      <div>
        <label className="label">Welcome message</label>
        <textarea rows={2} className="input" value={welcomeMessage} onChange={(e) => setWelcomeMessage(e.target.value)} />
      </div>
      <button type="submit" disabled={busy} className="btn-primary">
        {busy ? "Saving…" : "Save settings"}
      </button>
    </form>
  );
}
