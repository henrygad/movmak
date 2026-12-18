"use client";

import { useState } from "react";
import Image from "next/image";
import { createClient } from "@/lib/supabase/client";
import { LoaderCircle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { prepareGoogleInvitation } from "./prepare-google-invitation";

export function GoogleAuthButton({ nextPath, label, invitation, accountType, mode }: {
  nextPath: string;
  label: string;
  invitation?: { token: string; kind: "organization" | "family" };
  accountType?: "admin" | "host" | "security";
  mode?: "login" | "signup";
}) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function continueWithGoogle() {
    setBusy(true); setError(null);
    try {
      if (invitation && !await prepareGoogleInvitation(invitation.token, invitation.kind)) {
        setBusy(false);
        setError("This invitation could not be opened. Ask for a fresh link and try again.");
        return;
      }
      const callback = new URL("/auth/callback", window.location.origin);
      callback.searchParams.set("next", invitation ? "/app" : nextPath);
      if (accountType) callback.searchParams.set("role", accountType);
      if (mode) callback.searchParams.set("mode", mode);
      const { error: authError } = await createClient().auth.signInWithOAuth({ provider: "google", options: { redirectTo: callback.toString() } });
      if (!authError) return;
    } catch {
      // Report the same retry path for provider or network failures.
    }
    setBusy(false);
    setError("Google sign-in is unavailable. Try again or use another sign-in option.");
  }
  return <div className="mt-7"><Button className="h-12 w-full rounded-xl border-slate-300 bg-white font-bold text-slate-800 shadow-sm hover:bg-slate-50" variant="outline" type="button" disabled={busy} onClick={continueWithGoogle}>{busy ? <><LoaderCircle className="animate-spin" />Opening Google…</> : <><Image aria-hidden="true" alt="" height={20} src="/brand/google-g.svg" width={20} />{label}</>}</Button>{error ? <Alert className="mt-4 border-red-200 bg-red-50 text-red-900" variant="destructive"><AlertTitle>Google sign-in unavailable</AlertTitle><AlertDescription className="text-red-800">{error}</AlertDescription></Alert> : null}</div>;
}
