"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function GoogleAuthButton({ nextPath, label }: { nextPath: string; label: string }) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function continueWithGoogle() {
    setBusy(true); setError(null);
    const callback = new URL("/auth/callback", window.location.origin);
    callback.searchParams.set("next", nextPath);
    const { error: authError } = await createClient().auth.signInWithOAuth({ provider: "google", options: { redirectTo: callback.toString() } });
    if (authError) { setBusy(false); setError("Google sign-in is unavailable. Use email and password instead."); }
  }
  return <div className="mt-7"><button className="button-secondary w-full" type="button" disabled={busy} onClick={continueWithGoogle}><span className="mr-3 flex size-6 items-center justify-center rounded-full bg-white font-black text-blue-600">G</span>{busy ? "Opening Google…" : label}</button>{error ? <p className="alert-error mt-4" role="alert">{error}</p> : null}</div>;
}
