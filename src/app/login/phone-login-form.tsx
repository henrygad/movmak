"use client";

import { useEffect, useState } from "react";
import { normalizePhoneNumber } from "@/lib/phones/normalize";
import { syncVerifiedPhoneWithSession } from "@/lib/phones/sync-verified-phone";
import { createClient } from "@/lib/supabase/client";
import { CheckCircle2, LoaderCircle, MessageSquareText } from "lucide-react";
import { OtpInput } from "@/components/otp-input";
import { NigerianPhoneInput } from "@/components/nigerian-phone-input";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

const resendDelaySeconds = 60;

export function PhoneLoginForm({ nextPath, expectedRole }: { nextPath: string; expectedRole: "host" | "security" }) {
  const [phoneInput, setPhoneInput] = useState("");
  const [phone, setPhone] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [secondsUntilResend, setSecondsUntilResend] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (secondsUntilResend <= 0) return;
    const timer = window.setInterval(() => {
      setSecondsUntilResend((current) => Math.max(0, current - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [secondsUntilResend]);

  async function requestCode() {
    const normalized = normalizePhoneNumber(phoneInput);
    if (!normalized.ok) {
      setError(normalized.error);
      return;
    }

    setBusy(true);
    setError(null);
    setMessage(null);
    const { error: otpError } = await createClient().auth.signInWithOtp({
      phone: normalized.value,
      options: { shouldCreateUser: false },
    });
    setBusy(false);

    if (otpError) {
      setError("A sign-in code could not be requested. Wait a moment and try again.");
      return;
    }

    setPhone(normalized.value);
    setPhoneInput(normalized.value);
    setCode("");
    setSecondsUntilResend(resendDelaySeconds);
    setMessage("Enter the six-digit code for this phone number.");
  }

  async function verifyCode() {
    if (!phone || !/^\d{6}$/.test(code)) {
      setError("Enter the six-digit code.");
      return;
    }

    setBusy(true);
    setError(null);
    setMessage(null);
    const supabase = createClient();
    const { data, error: verifyError } = await supabase.auth.verifyOtp({
      phone,
      token: code,
      type: "sms",
    });

    if (verifyError || !data.session) {
      setBusy(false);
      setError("That code is invalid or expired. Request another code and try again.");
      return;
    }

    const { data: memberships } = await supabase.from("organization_memberships").select("role");
    const metadataRole = data.user?.user_metadata.account_type;
    const matchesRole = memberships?.some((membership) => membership.role === expectedRole)
      || (!memberships?.length && metadataRole === expectedRole);
    if (!matchesRole) {
      await supabase.auth.signOut();
      setBusy(false);
      setError(`This phone number is not registered as ${expectedRole === "host" ? "a resident" : "Security"}.`);
      return;
    }

    const synced = await syncVerifiedPhoneWithSession(data.session.access_token);
    if (!synced.phone) {
      setBusy(false);
      console.error("Verified phone profile sync failed", { status: synced.status });
      setError("You are signed in, but the verified phone could not be saved. Refresh and try again.");
      return;
    }

    window.location.assign(nextPath);
  }

  function changeNumber() {
    setPhone(null);
    setCode("");
    setSecondsUntilResend(0);
    setError(null);
    setMessage(null);
  }

  return (
    <section className="mt-7" aria-labelledby="phone-login-title">
      <h2 id="phone-login-title" className="sr-only">Sign in with phone</h2>
      {!phone ? (
        <div className="animate-in fade-in slide-in-from-right-2 mt-4 space-y-4">
          <label className="block text-sm font-bold text-slate-800" htmlFor="login-phone">
            Phone number
            <span className="mt-2 block"><NigerianPhoneInput id="login-phone" value={phoneInput} onChange={(value) => { setPhoneInput(value); setError(null); }} disabled={busy} /></span>
          </label>
          <Button className="h-12 w-full rounded-xl bg-emerald-700 font-black text-white hover:bg-emerald-800" type="button" onClick={requestCode} disabled={busy}>{busy ? <><LoaderCircle className="animate-spin" />Sending code…</> : <><MessageSquareText />Send sign-in code</>}</Button>
        </div>
      ) : (
        <div className="animate-in fade-in slide-in-from-right-2 mt-4 space-y-5">
          <div className="rounded-xl border border-emerald-100 bg-emerald-50/70 p-3 text-sm text-emerald-950"><p className="font-bold">Code sent</p><p className="mt-1 text-emerald-800">Enter the six digits sent for {phone}.</p></div>
          <div><p className="mb-2 text-sm font-bold text-slate-800">Verification code</p><OtpInput id="login-phone-code" value={code} onChange={(value) => { setCode(value); setError(null); }} disabled={busy} /></div>
          <Button className="h-12 w-full rounded-xl bg-emerald-700 font-black text-white hover:bg-emerald-800" type="button" onClick={verifyCode} disabled={busy || code.length !== 6}>{busy ? <><LoaderCircle className="animate-spin" />Verifying…</> : <><CheckCircle2 />Verify and sign in</>}</Button>
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <button className="link-button" type="button" onClick={changeNumber} disabled={busy}>Change number</button>
            <button className="link-button" type="button" onClick={requestCode} disabled={busy || secondsUntilResend > 0}>
              {secondsUntilResend > 0 ? `Resend in ${secondsUntilResend}s` : "Resend code"}
            </button>
          </div>
        </div>
      )}
      {error ? <Alert className="mt-4 border-red-200 bg-red-50 text-red-900" variant="destructive"><AlertTitle>Could not continue</AlertTitle><AlertDescription className="text-red-800">{error}</AlertDescription></Alert> : null}
      {message && !phone ? <Alert className="mt-4 border-emerald-200 bg-emerald-50 text-emerald-900"><AlertTitle>Code requested</AlertTitle><AlertDescription>{message}</AlertDescription></Alert> : null}
    </section>
  );
}
