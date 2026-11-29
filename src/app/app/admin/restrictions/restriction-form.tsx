"use client";

import { useActionState } from "react";
import { createRestriction, type RestrictionState } from "./actions";

const initial: RestrictionState = { error: null, message: null };

export function RestrictionForm() {
  const [state, action, pending] = useActionState(createRestriction, initial);
  return <form action={action} className="card mt-6"><h2 className="section-heading">Add reviewed restriction</h2><p className="copy">Use factual information. A possible match warns Security but never identifies or accuses a person automatically.</p><div className="mt-5 grid gap-4 sm:grid-cols-2"><label className="text-sm font-semibold">Full name<input className="field font-normal" name="fullName" minLength={2} maxLength={160} required /></label><label className="text-sm font-semibold">Phone <span className="font-normal text-slate-500">(optional)</span><input className="field font-normal" name="phone" inputMode="tel" /></label><label className="text-sm font-semibold">Reason<select className="field font-normal" name="reason" defaultValue="" required><option value="" disabled>Choose one</option><option value="security_incident">Security incident</option><option value="resident_request">Resident request</option><option value="management_decision">Management decision</option><option value="other">Other</option></select></label><label className="text-sm font-semibold">Expires <span className="font-normal text-slate-500">(optional)</span><input className="field font-normal" name="expiresAt" type="datetime-local" /></label><label className="text-sm font-semibold sm:col-span-2">Confidential review note<textarea className="field min-h-28 font-normal" name="note" minLength={10} maxLength={1000} required /></label></div>{state.error ? <p className="alert-error mt-4">{state.error}</p> : null}{state.message ? <p className="alert-success mt-4">{state.message}</p> : null}<button className="button-primary mt-5" disabled={pending}>{pending ? "Saving…" : "Create restriction"}</button></form>;
}
