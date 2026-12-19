"use client";

import { useActionState, useState, useTransition } from "react";
import { registerGateVisitor, verifyHostCode, type GateResult, type HostVerification } from "../actions";

const initial: GateResult = { error: null, message: null };
const noVerification: HostVerification = { error: null, hostMembershipId: null, hostName: null, purpose: null, attemptId: null };

export function NewVisitorForm({ gates, idempotencyKey }: { gates: { gate_id: string; gate_name: string }[]; idempotencyKey: string }) {
  const [state, action, pending] = useActionState(registerGateVisitor, initial);
  const [verification, setVerification] = useState(noVerification);
  const [code, setCode] = useState("");
  const [verifying, startVerification] = useTransition();

  return <div className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
    <section className="card">
      <p className="eyebrow">Required before entry registration</p>
      <h1 className="title">Verify the resident code</h1>
      <p className="copy">Ask the visitor for the resident’s current four-digit code. Visitor details can be entered only after Movmak verifies it.</p>
      <label className="mt-5 block font-semibold">Four-digit code
        <input
          className="field font-mono tracking-[0.2em]"
          inputMode="numeric"
          maxLength={4}
          autoComplete="one-time-code"
          value={code}
          onChange={(event) => { setCode(event.target.value.replace(/\D/g, "").slice(0, 4)); setVerification(noVerification); }}
        />
      </label>
      <button type="button" className="button-primary mt-3" disabled={verifying || code.length !== 4} onClick={() => startVerification(async () => setVerification(await verifyHostCode(code)))}>{verifying ? "Verifying…" : "Verify code"}</button>
      {verification.error ? <p className="alert-error mt-4" role="alert">{verification.error}</p> : null}
      {verification.hostMembershipId ? <div className="mt-4 rounded-lg bg-emerald-50 p-4 text-emerald-900" role="status"><p className="font-semibold">Code verified for {verification.hostName}</p><p className="mt-1 text-sm">Resident-selected reason: <strong>{verification.purpose}</strong></p></div> : null}
    </section>

    {verification.hostMembershipId && verification.attemptId !== null ? <form action={action} className="card">
      <input type="hidden" name="idempotencyKey" value={idempotencyKey} />
      <input type="hidden" name="hostMembershipId" value={verification.hostMembershipId} />
      <input type="hidden" name="hostCodeAttemptId" value={verification.attemptId} />
      <input type="hidden" name="purpose" value={verification.purpose ?? ""} />
      <p className="eyebrow">Code verified</p>
      <h2 className="section-heading">Register this visitor</h2>
      {state.error ? <p className="alert-error mt-5" role="alert">{state.error}</p> : null}
      {state.message ? <p className="alert-success mt-5" role="status">{state.message}</p> : null}
      <div className="mt-6 grid gap-5">
        <label className="font-semibold">Entry gate<select className="field font-normal" name="gateId" required defaultValue={gates[0]?.gate_id ?? ""}><option value="" disabled>Select gate</option>{gates.map((gate) => <option key={gate.gate_id} value={gate.gate_id}>{gate.gate_name}</option>)}</select></label>
        <label className="font-semibold">Visitor full name<input className="field font-normal" name="fullName" required minLength={2} maxLength={160} autoComplete="name" /></label>
        <label className="font-semibold">Visitor phone number<input className="field font-normal" name="phone" type="tel" required autoComplete="tel" /></label>
        <fieldset>
          <legend className="font-semibold">Arrival</legend>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            <label className="flex items-center gap-3 rounded-xl border border-slate-200 p-4 font-medium"><input type="radio" name="arrivalMode" value="on_foot" required /> On foot</label>
            <label className="flex items-center gap-3 rounded-xl border border-slate-200 p-4 font-medium"><input type="radio" name="arrivalMode" value="vehicle" required /> In a vehicle</label>
          </div>
          <span className="mt-2 block text-xs text-slate-500">Do not record a visitor vehicle plate number.</span>
        </fieldset>
        <label className="font-semibold">Number of companions<input className="field font-normal" name="companionCount" type="number" min={0} max={99} defaultValue={0} required /><span className="mt-2 block text-xs font-normal text-slate-500">Do not include the primary visitor.</span></label>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4"><p className="text-sm text-emerald-700">Resident-selected reason</p><p className="mt-1 font-bold text-emerald-950">{verification.purpose}</p><p className="mt-2 text-sm text-emerald-800">This reason is verified with the code and cannot be changed here.</p></div>
      </div>
      <button className="button-primary mt-7 w-full" disabled={pending || !gates.length}>{pending ? "Registering visitor…" : "Register and check in"}</button>
    </form> : <section className="card flex min-h-52 items-center justify-center text-center"><p className="max-w-sm text-sm text-slate-600">Verify a valid resident code first. The visitor registration form will appear here after verification.</p></section>}
  </div>;
}
