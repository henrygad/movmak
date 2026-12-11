"use client";

import { useActionState, useRef, useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { updateMemberProfile, type MemberProfileState } from "@/app/app/member-profile-actions";
import { PhoneVerificationForm } from "@/components/phone-verification-form";

const initial: MemberProfileState = { error: null, message: null };

export function MemberProfileForm({ role, contactEmail, fullName, phone, verifiedPhone = null }: {
  role: "host" | "security";
  contactEmail: string | null;
  fullName: string | null;
  phone: string | null;
  verifiedPhone?: string | null;
}) {
  const [state, action, pending] = useActionState(updateMemberProfile, initial);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const confirmed = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);

  return <><form ref={formRef} action={action} className="card mt-6" onSubmit={(event) => {
    if (confirmed.current) { confirmed.current = false; return; }
    event.preventDefault();
    if (!formRef.current?.reportValidity()) return;
    setConfirmOpen(true);
  }}>
    <p className="eyebrow">Personal details</p>
    <h2 className="section-heading mt-2">Your contact information</h2>
    <p className="copy">Changing your name, email, or verified phone does not require Security or administrator approval.</p>
    {state.error ? <p className="alert-error mt-5" role="alert">{state.error}</p> : null}
    {state.message ? <p className="alert-success mt-5" role="status">{state.message}</p> : null}
    <div className="mt-5 grid gap-4 sm:grid-cols-2">
      <label className="text-sm font-semibold">Full name<input className="field font-normal" name="fullName" defaultValue={fullName ?? ""} minLength={2} maxLength={160} autoComplete="name" required /></label>
      <label className="text-sm font-semibold">Contact email <span className="font-normal text-slate-500">(optional)</span><input className="field font-normal" name="contactEmail" type="email" defaultValue={contactEmail ?? ""} maxLength={320} autoComplete="email" /><span className="mt-2 block text-xs font-normal text-slate-500">For contact only. You will continue signing in with your phone.</span></label>
      {role === "security" ? <label className="text-sm font-semibold sm:col-span-2">Profile photo <span className="font-normal text-slate-500">(optional)</span><input className="field font-normal" name="profilePhoto" type="file" accept="image/png,image/jpeg,image/webp" /><span className="mt-2 block text-xs font-normal text-slate-500">PNG, JPEG, or WebP under 2 MB.</span></label> : null}
      <div className="sm:col-span-2"><PhoneVerificationForm verifiedPhone={verifiedPhone} />{!verifiedPhone && phone ? <p className="mt-2 text-xs text-amber-800">Legacy profile number: {phone}. Verify it to replace this number.</p> : null}</div>
    </div>
    <button className="button-primary mt-6" disabled={pending}>{pending ? "Saving…" : "Save personal details"}</button>
  </form><ConfirmDialog open={confirmOpen} title="Save personal details?" description="Your name and contact email will be updated. These changes will not pause your account. Phone changes are saved separately after OTP verification." confirmLabel="Save details" onClose={() => setConfirmOpen(false)} onConfirm={() => { setConfirmOpen(false); confirmed.current = true; formRef.current?.requestSubmit(); }} /></>;
}
