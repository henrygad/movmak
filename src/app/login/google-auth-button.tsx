"use client";

import { useState } from "react";
import Image from "next/image";
import { createClient } from "@/lib/supabase/client";
import { LoaderCircle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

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
  return <div className="mt-7"><Button className="h-12 w-full rounded-xl border-slate-300 bg-white font-bold text-slate-800 shadow-sm hover:bg-slate-50" variant="outline" type="button" disabled={busy} onClick={continueWithGoogle}>{busy ? <><LoaderCircle className="animate-spin" />Opening Google…</> : <><Image aria-hidden="true" alt="" height={20} src="/brand/google-g.svg" width={20} />{label}</>}</Button>{error ? <Alert className="mt-4 border-red-200 bg-red-50 text-red-900" variant="destructive"><AlertTitle>Google sign-in unavailable</AlertTitle><AlertDescription className="text-red-800">{error}</AlertDescription></Alert> : null}</div>;
}
