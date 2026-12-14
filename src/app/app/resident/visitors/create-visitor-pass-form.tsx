"use client";

import Image from "next/image";
import { useActionState } from "react";
import { registerResidentVisit, type ResidentVisitState } from "./new/actions";

const empty: ResidentVisitState = { error: null, visitReference: null, qrDataUrl: null };

export function CreateVisitorPassForm({ idempotencyKey, allowedPurposes, maxAllowedCompanions }: {
  idempotencyKey: string;
  allowedPurposes: string[];
  maxAllowedCompanions: number;
}) {
  const [state, action, pending] = useActionState(registerResidentVisit, empty);

  if (state.visitReference && state.qrDataUrl) return <section className="card text-center">
    <p className="eyebrow">Visitor pass created</p>
    <h2 className="title">{state.visitReference}</h2>
    <p className="copy mx-auto">Send this private QR pass to your visitor. They should show the pass to Security.</p>
    <Image unoptimized className="mx-auto mt-5 w-full max-w-sm" width={640} height={640} src={state.qrDataUrl} alt={`QR pass for ${state.visitReference}`} />
    <div className="mt-5 flex flex-wrap justify-center gap-3">
      <a className="button-primary" href={state.qrDataUrl} download={`movmak-${state.visitReference}.png`}>Download pass</a>
      <button className="button-secondary" type="button" onClick={() => navigator.share?.({ title: state.visitReference ?? "Movmak visitor pass", text: "Your Movmak visitor pass", url: state.qrDataUrl ?? undefined })}>Share pass</button>
    </div>
  </section>;

  return <form action={action} className="card">
    <div><p className="eyebrow">Create QR pass</p><h2 className="section-heading mt-2">Enter visitor details</h2><p className="copy">Movmak will create the pass for you to send directly to the visitor.</p></div>
    <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
    <div className="mt-5 grid gap-4 sm:grid-cols-2">
      <label className="text-sm font-semibold">Visitor name<input className="field font-normal" name="fullName" minLength={2} maxLength={160} required /></label>
      <label className="text-sm font-semibold">Phone<input className="field font-normal" name="phone" inputMode="tel" required /></label>
      <label className="text-sm font-semibold">Purpose<select className="field font-normal" name="purpose" defaultValue="" required><option value="" disabled>Choose one</option>{allowedPurposes.map((purpose) => <option key={purpose}>{purpose}</option>)}</select></label>
      <label className="text-sm font-semibold">Companions<input className="field font-normal" name="companionCount" type="number" min={0} max={maxAllowedCompanions} defaultValue={0} required /><span className="mt-1 block text-xs font-normal text-slate-500">Organization limit: {maxAllowedCompanions}</span></label>
    </div>
    {state.error ? <p className="alert-error mt-4" role="alert">{state.error}</p> : null}
    <button className="button-primary mt-5" disabled={pending}>{pending ? "Creating…" : "Create visitor pass"}</button>
  </form>;
}
