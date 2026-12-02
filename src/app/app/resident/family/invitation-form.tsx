"use client";

import { useActionState, useState } from "react";
import { inviteFamilyMember, type FamilyInvitationState } from "./actions";

const initial: FamilyInvitationState = { error: null, invitationPath: null, message: null };

export function FamilyInvitationForm() {
  const [state, action, pending] = useActionState(inviteFamilyMember, initial);
  const [copied, setCopied] = useState(false);

  async function copyInvitation() {
    if (!state.invitationPath) return;
    const invitationUrl = new URL(state.invitationPath, window.location.origin).toString();
    await navigator.clipboard.writeText(invitationUrl);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  async function shareInvitation() {
    if (!state.invitationPath) return;
    const url = new URL(state.invitationPath, window.location.origin).toString();
    if (navigator.share) await navigator.share({ title: "Movmak family invitation", text: "Use your invited phone number to join my Movmak household.", url });
    else await copyInvitation();
  }

  return <form action={action} className="card mt-6">
    <p className="eyebrow">Family members</p><h2 className="section-heading mt-2">Add a household member</h2>
    <p className="copy">Enter their phone number, then send the private link to them. They use that same number and an OTP to create or sign in to their Resident account.</p>
    <div className="mt-5 grid gap-4 sm:grid-cols-2"><label className="text-sm font-semibold">Full name<input className="field font-normal" name="fullName" minLength={2} maxLength={160} required /></label><label className="text-sm font-semibold">Nigerian phone number<input className="field font-normal" name="phone" inputMode="tel" autoComplete="tel" placeholder="0803 123 4567" required /></label></div>
    {state.error ? <p className="alert-error mt-4" role="alert">{state.error}</p> : null}{state.message ? <p className="alert-success mt-4" role="status">{state.message}</p> : null}
    {state.invitationPath ? <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4"><p className="break-all text-sm text-emerald-950">{state.invitationPath}</p><p className="mt-2 text-xs text-emerald-800">This secure link is shown once. It expires after seven days and works only with the invited phone number.</p><div className="mt-4 flex flex-wrap gap-2"><button className="button-secondary" type="button" onClick={copyInvitation}>{copied ? "Copied" : "Copy link"}</button><button className="button-secondary" type="button" onClick={shareInvitation}>Share link</button></div></div> : null}
    <button className="button-primary mt-5" disabled={pending}>{pending ? "Creating…" : "Create family invitation"}</button>
  </form>;
}
