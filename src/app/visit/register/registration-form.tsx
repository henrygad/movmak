"use client";

import Image from "next/image";
import { useActionState, useRef, useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { registerVisitor, type RegistrationState } from "./actions";
import { phoneNumbersMatch } from "@/lib/visits/validation";

const emptyRegistrationState: RegistrationState = {
  error: null,
  visitReference: null,
  qrDataUrl: null,
  organization: null,
};

export function RegistrationForm({ token, initialState = emptyRegistrationState, idempotencyKey, purpose = "", maxCompanionCount = 0 }: {
  token: string;
  initialState?: RegistrationState;
  idempotencyKey?: string;
  purpose?: string;
  maxCompanionCount?: number;
}) {
  const [state, action, pending] = useActionState(registerVisitor, initialState);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [phone, setPhone] = useState("");
  const [phoneConfirmation, setPhoneConfirmation] = useState("");
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const confirmedSubmission = useRef(false);

  async function shareQr() {
    if (!state.qrDataUrl || !state.visitReference) return;
    try {
      const blob = await (await fetch(state.qrDataUrl)).blob();
      const file = new File([blob], `movmak-${state.visitReference}.png`, { type: "image/png" });
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ title: `Movmak visit ${state.visitReference}`, text: "My Movmak visit QR", files: [file] });
        setFeedback("QR shared.");
      } else setFeedback("Sharing is unavailable here. Download the QR instead.");
    } catch {
      setFeedback("Sharing was cancelled or unavailable.");
    }
  }

  if (state.visitReference && state.qrDataUrl) {
    return <section className="card text-center print:border-0 print:p-0 print:shadow-none">
      <div className="wordmark justify-center"><span className="wordmark-mark">M</span><span>Movmak</span></div>
      {state.organization ? <div className="mt-6 flex items-center justify-center gap-3">
        {state.organization.logoUrl ? <Image unoptimized src={state.organization.logoUrl} alt={`${state.organization.name} logo`} width={48} height={48} className="size-12 rounded-xl object-contain" /> : <span aria-hidden="true" className="flex size-12 items-center justify-center rounded-xl bg-emerald-100 text-lg font-black text-emerald-800">{state.organization.name.charAt(0)}</span>}
        <p className="text-left text-lg font-bold text-slate-950">{state.organization.name}</p>
      </div> : null}
      <p className="eyebrow mt-6">Registration complete</p>
      <h1 className="title">Your visit QR is ready</h1>
      <p className="copy mx-auto">Visit ID <strong>{state.visitReference}</strong>. Show this QR at the gate.</p>
      <div className="mx-auto mt-6 max-w-sm rounded-2xl border border-slate-200 bg-white p-4 shadow-sm print:border-0 print:shadow-none"><Image unoptimized width={640} height={640} className="h-auto w-full" src={state.qrDataUrl} alt={`QR credential for visit ${state.visitReference}`} /></div>
      {feedback ? <p className="alert-success mt-5 print:hidden" role="status">{feedback}</p> : null}
      <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row print:hidden">
        <a className="button-primary" href={state.qrDataUrl} download={`movmak-${state.visitReference}.png`}>Download QR</a>
        <button className="button-secondary" type="button" onClick={() => window.print()}>Print QR</button>
        <button className="button-secondary" type="button" onClick={shareQr}>Share QR</button>
      </div>
      <p className="mt-5 text-sm text-slate-500">Save or screenshot this QR. Keep it private.</p>
    </section>;
  }

  return <>
    <form
      ref={formRef}
      action={action}
      className="card"
      onSubmit={(event) => {
        if (confirmedSubmission.current) {
          confirmedSubmission.current = false;
          return;
        }
        event.preventDefault();
        setPhoneError(null);
        setConfirmOpen(true);
      }}
    >
      <div className="wordmark"><span className="wordmark-mark">M</span><span>Movmak</span></div>
      <p className="eyebrow mt-8">Visitor registration</p>
      <h1 className="title">Register your visit</h1>
      <p className="copy">Enter the details security will confirm at the gate.</p>
      <input type="hidden" name="token" value={token} />
      <input type="hidden" name="idempotencyKey" value={idempotencyKey ?? "saved-visit"} />
      <input type="hidden" name="phoneConfirmation" value={phoneConfirmation} />
      {state.error ? <p className="alert-error mt-5" role="alert">{state.error}</p> : null}
      {phoneError ? <p className="alert-error mt-5" role="alert">{phoneError}</p> : null}
      <div className="mt-7 grid gap-5">
        <label className="text-sm font-bold text-slate-800">Full name<input className="field font-normal" name="fullName" minLength={2} maxLength={160} autoComplete="name" required /></label>
        <label className="text-sm font-bold text-slate-800">Phone number<input className="field font-normal" name="phone" minLength={3} maxLength={40} inputMode="tel" autoComplete="tel" value={phone} onChange={(event) => { setPhone(event.target.value); setPhoneError(null); }} required /></label>
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4"><p className="text-sm text-slate-500">Resident-selected reason</p><p className="font-semibold text-slate-900">{purpose}</p></div>
        <label className="text-sm font-bold text-slate-800">Companions<input className="field font-normal" name="companionCount" type="number" min={0} max={maxCompanionCount} defaultValue={0} required /><span className="mt-2 block text-xs font-normal text-slate-500">Do not include yourself. This organization allows up to {maxCompanionCount} companion{maxCompanionCount === 1 ? "" : "s"}.</span></label>
      </div>
      <button className="button-primary mt-7 w-full" disabled={pending}>{pending ? "Registering…" : "Confirm and get QR"}</button>
    </form>
    <ConfirmDialog
      open={confirmOpen}
      title="Confirm your phone number"
      description={`Is ${phone.trim()} the correct number for this visit? Security may use it to identify your registration.`}
      confirmLabel="Confirm and get QR"
      cancelLabel="Close"
      onClose={() => setConfirmOpen(false)}
      onConfirm={() => {
        if (!phoneNumbersMatch(phone, phoneConfirmation)) {
          setPhoneError("Phone numbers do not match. Please check and try again.");
          setConfirmOpen(false);
          return;
        }
        setConfirmOpen(false);
        confirmedSubmission.current = true;
        formRef.current?.requestSubmit();
      }}
    >
      <label className="mt-5 block text-sm font-bold text-slate-800" htmlFor="phone-confirmation">
        Enter the phone number again
        <input
          className="field font-normal"
          id="phone-confirmation"
          minLength={3}
          maxLength={40}
          inputMode="tel"
          autoComplete="tel"
          value={phoneConfirmation}
          onChange={(event) => { setPhoneConfirmation(event.target.value); setPhoneError(null); }}
          required
        />
      </label>
    </ConfirmDialog>
  </>;
}
