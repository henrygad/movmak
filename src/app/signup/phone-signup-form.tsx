"use client";

import { useEffect, useState } from "react";
import { normalizePhoneNumber } from "@/lib/phones/normalize";
import { syncVerifiedPhoneWithSession } from "@/lib/phones/sync-verified-phone";
import { createClient } from "@/lib/supabase/client";

const resendDelaySeconds = 60;

export function PhoneSignupForm({ role, nextPath }: { role: "host" | "security"; nextPath: string }) {
  const [phoneInput, setPhoneInput] = useState("");
  const [phone, setPhone] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [secondsUntilResend, setSecondsUntilResend] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (secondsUntilResend <= 0) return;
    const timer = window.setInterval(() => setSecondsUntilResend((current) => Math.max(0, current - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [secondsUntilResend]);

  async function requestCode() {
    const normalized = normalizePhoneNumber(phoneInput);
    if (!normalized.ok) { setError(normalized.error); return; }
    setBusy(true); setError(null); setMessage(null);
    const { error: otpError } = await createClient().auth.signInWithOtp({
      phone: normalized.value,
      options: { shouldCreateUser: true, data: { account_type: role } },
    });
    setBusy(false);
    if (otpError) { setError("A verification code could not be requested. Wait a moment and try again."); return; }
    setPhone(normalized.value); setPhoneInput(normalized.value); setCode("");
    setSecondsUntilResend(resendDelaySeconds);
    setMessage("Enter the six-digit OTP for this phone number.");
  }

  async function verifyCode() {
    if (!phone || !/^\d{6}$/.test(code)) { setError("Enter the six-digit code."); return; }
    setBusy(true); setError(null); setMessage(null);
    const supabase = createClient();
    const { data, error: verifyError } = await supabase.auth.verifyOtp({ phone, token: code, type: "sms" });
    if (verifyError || !data.session) { setBusy(false); setError("That code is invalid or expired. Request another code and try again."); return; }
    const accountType = data.user?.user_metadata.account_type;
    if (accountType !== role) {
      await supabase.auth.signOut(); setBusy(false);
      setError("This phone number already belongs to a different Movmak account type."); return;
    }
    const synced = await syncVerifiedPhoneWithSession(data.session.access_token);
    if (!synced.phone) { setBusy(false); setError("Your account was created, but the phone profile could not be prepared. Sign in and try again."); return; }
    window.location.assign(nextPath);
  }

  return <div className="mt-8 space-y-4">
    {!phone ? <><label className="block text-sm font-medium text-slate-800">Nigerian phone number<input className="field font-normal" value={phoneInput} onChange={(event) => { setPhoneInput(event.target.value); setError(null); }} inputMode="tel" autoComplete="tel" placeholder="0803 123 4567" disabled={busy} /></label><button className="button-primary w-full" type="button" onClick={requestCode} disabled={busy}>{busy ? "Sending OTP…" : "Send OTP"}</button></> : <><p className="text-sm text-slate-700">OTP requested for <strong>{phone}</strong></p><label className="block text-sm font-medium text-slate-800">Six-digit OTP<input className="field font-normal tracking-widest" value={code} onChange={(event) => { setCode(event.target.value.replace(/\D/g, "").slice(0, 6)); setError(null); }} inputMode="numeric" autoComplete="one-time-code" placeholder="6-digit code" disabled={busy} /></label><button className="button-primary w-full" type="button" onClick={verifyCode} disabled={busy || code.length !== 6}>{busy ? "Verifying…" : "Verify and continue"}</button><div className="flex items-center justify-between text-sm"><button className="link-button" type="button" onClick={() => { setPhone(null); setCode(""); setError(null); }} disabled={busy}>Change number</button><button className="link-button" type="button" onClick={requestCode} disabled={busy || secondsUntilResend > 0}>{secondsUntilResend > 0 ? `Resend in ${secondsUntilResend}s` : "Resend OTP"}</button></div></>}
    {error ? <p className="alert-error" role="alert">{error}</p> : null}{message ? <p className="alert-success" role="status">{message}</p> : null}
  </div>;
}
