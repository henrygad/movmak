"use client";

import { useActionState, useState, useTransition } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { reviewResidentVehicle, type GateResult } from "../actions";

const initialState: GateResult = { error: null, message: null };

export function VehicleReviewForm({ vehicleId, plate }: { vehicleId: string; plate: string }) {
  const [state, action] = useActionState(reviewResidentVehicle, initialState);
  const [choice, setChoice] = useState<"verified" | "rejected" | null>(null);
  const [note, setNote] = useState("");
  const [pending, startTransition] = useTransition();

  return (
    <div className="mt-5 border-t border-slate-200 pt-5">
      <label className="text-sm font-semibold">Verification note <span className="font-normal text-slate-500">(required when rejecting)</span><textarea className="field min-h-20 font-normal" maxLength={500} value={note} onChange={(event) => setNote(event.target.value)} /></label>
      {state.error ? <p className="alert-error mt-4">{state.error}</p> : null}
      {state.message ? <p className="alert-success mt-4">{state.message}</p> : null}
      <div className="mt-4 flex flex-wrap gap-3">
        <button className="button-primary" type="button" disabled={pending} onClick={() => setChoice("verified")}>Verify physically</button>
        <button className="button-secondary" type="button" disabled={pending} onClick={() => setChoice("rejected")}>Reject vehicle</button>
      </div>
      <ConfirmDialog
        open={choice !== null}
        title={choice === "verified" ? `Verify ${plate}?` : `Reject ${plate}?`}
        description={choice === "verified" ? "Confirm only after physically comparing the plate, colour, make, and model." : "The resident will see the rejection and review note."}
        confirmLabel={choice === "verified" ? "Confirm verification" : "Confirm rejection"}
        onClose={() => setChoice(null)}
        onConfirm={() => {
          const decision = choice;
          setChoice(null);
          if (!decision) return;
          const formData = new FormData();
          formData.set("vehicleId", vehicleId);
          formData.set("decision", decision);
          formData.set("reviewNote", note);
          startTransition(() => action(formData));
        }}
      />
    </div>
  );
}
