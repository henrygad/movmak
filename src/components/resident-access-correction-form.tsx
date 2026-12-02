"use client";

import { useActionState } from "react";
import { correctResidentAccess, type GateResult } from "@/app/app/security/actions";

const initialState: GateResult = { error: null, message: null };

export function ResidentAccessCorrectionForm({
  eventId,
  currentDirection,
}: {
  eventId: string;
  currentDirection: "entry" | "exit";
}) {
  const [state, action, pending] = useActionState(correctResidentAccess, initialState);
  return (
    <details className="mt-4 border-t border-slate-200 pt-3">
      <summary className="link-button cursor-pointer text-sm">Correct latest movement</summary>
      <form action={action} className="mt-4 grid gap-3">
        <input type="hidden" name="eventId" value={eventId} />
        <label className="text-sm font-semibold">Correct movement<select className="field font-normal" name="direction" defaultValue={currentDirection === "entry" ? "exit" : "entry"}><option value="entry">Entry</option><option value="exit">Exit</option></select></label>
        <label className="text-sm font-semibold">Correction reason<textarea className="field min-h-20 font-normal" name="reason" minLength={10} maxLength={1000} required /></label>
        {state.error ? <p className="alert-error">{state.error}</p> : null}
        {state.message ? <p className="alert-success">{state.message}</p> : null}
        <button className="button-secondary justify-self-start" disabled={pending}>{pending ? "Recording..." : "Record correction"}</button>
      </form>
    </details>
  );
}
