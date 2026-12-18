"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { normalizePhoneNumber } from "@/lib/phones/normalize";
import { syncVerifiedPhoneWithSession } from "@/lib/phones/sync-verified-phone";
import { createClient } from "@/lib/supabase/client";
import { CheckCircle2, LoaderCircle, MessageSquareText } from "lucide-react";
import { NigerianPhoneInput } from "@/components/nigerian-phone-input";
import { OtpInput } from "@/components/otp-input";
import { Button } from "@/components/ui/button";

export function PhoneVerificationForm({ verifiedPhone }: { verifiedPhone: string | null }) {
  const router = useRouter();
  const [phone, setPhone] = useState(verifiedPhone ?? "");
  const [code, setCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [secondsUntilResend, setSecondsUntilResend] = useState(0);

  useEffect(() => {
    if (secondsUntilResend <= 0) return;
    const timer = window.setInterval(() => {
      setSecondsUntilResend((current) => Math.max(0, current - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [secondsUntilResend]);

  async function sendCode() {
    const normalized = normalizePhoneNumber(phone);
    if (!normalized.ok) { setError(normalized.error); return; }
    setBusy(true); setError(null); setMessage(null);
    const { error: updateError } = await createClient().auth.updateUser({ phone: normalized.value });
    setBusy(false);
    if (updateError) { setError("A verification code could not be requested. Wait a moment and try again."); return; }
    setPhone(normalized.value); setCodeSent(true); setSecondsUntilResend(60); setMessage("Enter the six-digit code for this phone number.");
  }

  async function verifyCode() {
    if (!/^\d{6}$/.test(code)) { setError("Enter the six-digit SMS code."); return; }
    setBusy(true); setError(null); setMessage(null);
    const supabase = createClient();
    const { data: verification, error: verifyError } = await supabase.auth.verifyOtp({ phone, token: code, type: "phone_change" });
    if (verifyError) {
      setBusy(false);
      if (verifyError.code === "refresh_token_not_found") {
        await supabase.auth.signOut({ scope: "local" });
        router.replace("/login?phoneVerification=session-expired");
        router.refresh();
        return;
      }
      setError("That code is invalid or expired. Request a new code and try again.");
      return;
    }
    const accessToken = verification.session?.access_token
      ?? (await supabase.auth.getSession()).data.session?.access_token;
    const synced = accessToken
      ? await syncVerifiedPhoneWithSession(accessToken)
      : { phone: null, status: null };
    setBusy(false);
    if (!synced.phone) {
      console.error("Verified phone profile sync failed", { status: synced.status });
      setError("Your verified phone could not be saved. Sign in again and retry.");
      return;
    }
    setPhone(synced.phone); setCode(""); setCodeSent(false); setMessage("Phone number verified.");
    router.refresh();
  }

  return <section className="rounded-xl border border-slate-200 bg-slate-50 p-4">
    <p className="text-sm font-bold text-slate-900">Verify a phone number (optional)</p>
    <p className="mt-1 text-xs text-slate-600">We will send a secure verification code to this number.</p>
    <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto]">
      <NigerianPhoneInput id="verified-phone" value={phone} onChange={(value) => { setPhone(value); setCodeSent(false); setError(null); }} disabled={busy} />
      <Button className="h-12 rounded-xl" variant="outline" type="button" onClick={sendCode} disabled={busy || (codeSent && secondsUntilResend > 0)}>{busy ? <><LoaderCircle className="animate-spin" />Please wait…</> : <><MessageSquareText />{codeSent && secondsUntilResend > 0 ? `Resend in ${secondsUntilResend}s` : verifiedPhone ? "Change phone" : codeSent ? "Resend code" : "Send code"}</>}</Button>
    </div>
    {codeSent ? <div className="animate-in fade-in slide-in-from-right-2 mt-4 space-y-3"><OtpInput id="phone-change-code" value={code} onChange={(value) => { setCode(value); setError(null); }} disabled={busy} /><Button className="h-11 w-full rounded-xl bg-emerald-700 font-bold text-white hover:bg-emerald-800" type="button" onClick={verifyCode} disabled={busy || code.length !== 6}>{busy ? <><LoaderCircle className="animate-spin" />Verifying…</> : <><CheckCircle2 />Verify phone</>}</Button></div> : null}
    {error ? <p className="alert-error mt-3" role="alert">{error}</p> : null}
    {message ? <p className="alert-success mt-3" role="status">{message}</p> : null}
  </section>;
}
