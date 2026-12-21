"use client";

import { useActionState, useRef, useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { submitSecurityReport, type ReportState } from "./actions";

const initial: ReportState = { error: null, message: null };
const lostPhoneCategory = "Lost or stolen phone or number";

export function SecurityReportForm() {
  const [state, action, pending] = useActionState(submitSecurityReport, initial);
  const [category, setCategory] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const confirmed = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);
  const lostPhone = category === lostPhoneCategory;

  return <>
    <form ref={formRef} action={action} className="card mt-6" onSubmit={(event) => {
      if (!lostPhone || confirmed.current) { confirmed.current = false; return; }
      event.preventDefault();
      if (!formRef.current?.reportValidity()) return;
      setConfirmOpen(true);
    }}>
      <h2 className="section-heading">Submit a report</h2>
      <div className="mt-5 grid gap-4">
        <label className="text-sm font-semibold">Category
          <select className="field font-normal" name="category" value={category} onChange={(event) => setCategory(event.target.value)} required>
            <option value="" disabled>Choose one</option>
            <option>Suspicious activity</option>
            <option>Access concern</option>
            <option>Safety hazard</option>
            <option>{lostPhoneCategory}</option>
            <option>Other security concern</option>
          </select>
        </label>
        <label className="text-sm font-semibold">What happened?
          <textarea className="field min-h-32 font-normal" name="details" minLength={10} maxLength={2000} required />
        </label>
      </div>
      {lostPhone ? <p className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm leading-6 text-red-900">Submitting this report immediately suspends your account and signs out its sessions. Family members&apos; accounts stay active. An administrator must verify you before restoring access.</p> : null}
      {state.error ? <p className="alert-error mt-4" role="alert">{state.error}</p> : null}
      {state.message ? <p className="alert-success mt-4" role="status">{state.message}</p> : null}
      <button className="button-primary mt-5" disabled={pending}>{pending ? "Submitting…" : lostPhone ? "Suspend my account and report" : "Submit report"}</button>
    </form>
    <ConfirmDialog
      open={confirmOpen}
      title="Suspend your account?"
      description="Movmak will suspend only your account, revoke your resident pass and current visitor invitation credentials, and sign out all your sessions. Your family members’ accounts will stay active."
      confirmLabel="Suspend and report"
      dangerous
      onClose={() => setConfirmOpen(false)}
      onConfirm={() => { setConfirmOpen(false); confirmed.current = true; formRef.current?.requestSubmit(); }}
    />
  </>;
}
