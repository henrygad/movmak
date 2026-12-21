"use client";

import { useActionState } from "react";
import { verifyLostPhoneRecovery, type RecoveryVerificationState } from "./actions";

const initialState: RecoveryVerificationState = { error: null, message: null };

export function LostPhoneRecoveryForm({ reportId }: { reportId: string }) {
  const [state, action, pending] = useActionState(verifyLostPhoneRecovery, initialState);

  return <form action={action} className="mt-4 rounded-xl border border-red-200 bg-white p-4">
    <input type="hidden" name="reportId" value={reportId} />
    <label className="flex items-start gap-3 text-sm leading-6 text-slate-800">
      <input className="mt-1 size-4 accent-emerald-700" name="verifiedInPerson" type="checkbox" required />
      <span>I met the resident in person and verified their identity before restoring this account.</span>
    </label>
    {state.error ? <p className="alert-error mt-3" role="alert">{state.error}</p> : null}
    {state.message ? <p className="alert-success mt-3" role="status">{state.message}</p> : null}
    <button className="button-primary mt-4" disabled={pending}>{pending ? "Recording verification…" : "Record verification and restore this resident"}</button>
  </form>;
}
