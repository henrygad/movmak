"use client";

import { useActionState, useState } from "react";
import { inviteFamilyMember, type FamilyInvitationState } from "./actions";

const initial: FamilyInvitationState = { error: null, invitationPath: null, message: null };

export function FamilyInvitationForm() {
  const [state, action, pending] = useActionState(inviteFamilyMember, initial);
  const [copied, setCopied] = useState(false);
  const [method, setMethod] = useState<"email" | "phone">("email");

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
    if (navigator.share) await navigator.share({ title: "Movmak family invitation", text: "Use the contact I invited to join my Movmak household.", url });
    else await copyInvitation();
  }

  return <form action={action} className="card mt-6">
    <p className="eyebrow">Family members</p><h2 className="section-heading mt-2">Add a household member</h2>
    <p className="copy">Send them a private link. Only the invited Google account or verified phone can accept it.</p>
    <div className="mt-5 grid gap-4 sm:grid-cols-2">
      <label className="text-sm font-semibold">Full name<input className="field font-normal" name="fullName" minLength={2} maxLength={160} required /></label>
      <label className="text-sm font-semibold">Invite using<select className="field font-normal" value={method} onChange={(event) => setMethod(event.target.value === "phone" ? "phone" : "email")}><option value="email">Google account email</option><option value="phone">Phone number</option></select></label>
      {method === "email"
        ? <label className="text-sm font-semibold">Google account email<input className="field font-normal" name="email" type="email" maxLength={320} required /></label>
        : <label className="text-sm font-semibold">Phone number<input className="field font-normal" name="phone" type="tel" required /></label>}
    </div>
    {state.error ? <p className="alert-error mt-4" role="alert">{state.error}</p> : null}{state.message ? <p className="alert-success mt-4" role="status">{state.message}</p> : null}
    {state.invitationPath ? <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4"><p className="break-all text-sm text-emerald-950">{state.invitationPath}</p><p className="mt-2 text-xs text-emerald-800">This private link is shown once and expires after seven days.</p><div className="mt-4 flex flex-wrap gap-2"><button className="button-secondary" type="button" onClick={copyInvitation}>{copied ? "Copied" : "Copy link"}</button><button className="button-secondary" type="button" onClick={shareInvitation}>Share link</button></div></div> : null}
    <button className="button-primary mt-5" disabled={pending}>{pending ? "Creating…" : "Create family invitation"}</button>
  </form>;
}
