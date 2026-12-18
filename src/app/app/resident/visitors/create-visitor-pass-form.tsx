"use client";

import Image from "next/image";
import { useActionState } from "react";
import { registerResidentVisit, type ResidentVisitState } from "./new/actions";
import { downloadQrImage, shareQrImage } from "@/lib/qr/share-image";
import { useState } from "react";

const empty: ResidentVisitState = { error: null, visitReference: null, qrDataUrl: null };

export function CreateVisitorPassForm({ idempotencyKey, allowedPurposes, maxAllowedCompanions }: {
  idempotencyKey: string;
  allowedPurposes: string[];
  maxAllowedCompanions: number;
}) {
  const [state, action, pending] = useActionState(registerResidentVisit, empty);
  const [feedback, setFeedback] = useState<string | null>(null);

  if (state.visitReference && state.qrDataUrl) return <section className="card text-center">
    <p className="eyebrow">Visitor pass created</p>
    <h2 className="title">{state.visitReference}</h2>
    <p className="copy mx-auto">Send this private QR pass to your visitor. They should show the pass to Security.</p>
    <Image unoptimized className="mx-auto mt-5 w-full max-w-sm" width={640} height={640} src={state.qrDataUrl} alt={`QR pass for ${state.visitReference}`} />
    <div className="mt-5 flex flex-wrap justify-center gap-3">
      <button className="button-primary" type="button" onClick={() => void downloadQrImage(state.qrDataUrl!, `movmak-${state.visitReference}.png`)}>Download pass</button>
      <button className="button-secondary" type="button" onClick={async () => { try { const result = await shareQrImage(state.qrDataUrl!, `movmak-${state.visitReference}.png`, state.visitReference!); setFeedback(result === "shared" ? "Pass shared." : "Sharing is unavailable. The QR image was downloaded so you can share it."); } catch { setFeedback("Could not share the pass. Download the QR image and share it from your device."); } }}>Share pass</button>
    </div>
    {feedback ? <p className="mt-3 text-sm text-slate-700" role="status">{feedback}</p> : null}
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
