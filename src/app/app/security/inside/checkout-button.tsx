"use client";

import { useState, useTransition } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { checkOutVisit } from "../actions";

export function CheckoutButton({ visitId, gates, disabled = false }: { visitId: string; gates: { gate_id: string; gate_name: string }[]; disabled?: boolean }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [gateId, setGateId] = useState(gates[0]?.gate_id ?? "");

  return <div>
    <label className="block text-sm font-semibold">Exit gate
      <select className="field min-w-48 font-normal" value={gateId} onChange={(event) => setGateId(event.target.value)}>
        <option value="" disabled>Select gate</option>
        {gates.map((gate) => <option key={gate.gate_id} value={gate.gate_id}>{gate.gate_name}</option>)}
      </select>
    </label>
    <button className="button-secondary" disabled={pending || disabled} onClick={() => setConfirmOpen(true)}>{pending ? "Checking out…" : "Check out"}</button>
    {disabled ? <p className="mt-2 max-w-56 text-sm text-slate-600">Scan this visitor’s QR pass to record their exit.</p> : null}
    {error ? <p className="mt-2 text-sm text-red-800" role="alert">{error}</p> : null}
    <ConfirmDialog
      open={confirmOpen}
      title="Check this visitor out?"
      description="This records the departure time and permanently closes this visit QR."
      confirmLabel="Check out visitor"
      onClose={() => setConfirmOpen(false)}
      onConfirm={() => {
        setConfirmOpen(false);
        startTransition(async () => {
          const result = await checkOutVisit(visitId, gateId);
          setError(result.error);
        });
      }}
    />
  </div>;
}
