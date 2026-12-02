"use client";

import { useActionState } from "react";
import { saveOrganizationGate, type GateActionState } from "./actions";

const initialState: GateActionState = { error: null, message: null };

export function GateForm({ gate }: { gate?: { gate_id: string; gate_name: string; is_active: boolean } }) {
  const [state, action, pending] = useActionState(saveOrganizationGate, initialState);
  return (
    <form action={action} className={gate ? "rounded-xl border border-slate-200 p-4" : "mt-5 rounded-xl border border-dashed border-slate-300 p-4"}>
      {gate ? <input type="hidden" name="gateId" value={gate.gate_id} /> : null}
      <div className="flex flex-wrap items-end gap-3">
        <label className="min-w-52 flex-1 text-sm font-semibold">Gate name<input className="field font-normal" name="name" defaultValue={gate?.gate_name} maxLength={80} required /></label>
        {gate ? <label className="flex min-h-11 items-center gap-2 text-sm font-semibold"><input type="checkbox" name="isActive" defaultChecked={gate.is_active} /> Active</label> : null}
        <button className={gate ? "button-secondary" : "button-primary"} disabled={pending}>{pending ? "Saving..." : gate ? "Save gate" : "Add gate"}</button>
      </div>
      {state.error ? <p className="alert-error mt-3">{state.error}</p> : null}
      {state.message ? <p className="alert-success mt-3">{state.message}</p> : null}
    </form>
  );
}
