"use client";

import { useActionState, useRef, useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { useRouter } from "next/navigation";
import { verifyHostLocation, type LocationVerificationState } from "../actions";

const initial: LocationVerificationState = { error: null, message: null };

export function LocationVerificationForm({ targetId, targetType, occupancyType, areaZone, houseNumber, flatUnit }: {
  targetId: string;
  targetType: string;
  occupancyType: string | null;
  areaZone: string | null;
  houseNumber: string | null;
  flatUnit: string | null;
}) {
  const [state, action, pending] = useActionState(verifyHostLocation, initial);
  const router = useRouter();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const confirmed = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);

  return <>
    <form ref={formRef} action={async (formData) => { await action(formData); router.refresh(); }} className="mt-5 grid gap-4" onSubmit={(event) => {
      if (confirmed.current) { confirmed.current = false; return; }
      event.preventDefault();
      if (!formRef.current?.reportValidity()) return;
      setConfirmOpen(true);
    }}>
      <input type="hidden" name="targetId" value={targetId} />
      <input type="hidden" name="targetType" value={targetType} />
      <div className="grid gap-4 sm:grid-cols-2">
      <label className="text-sm font-semibold">Occupancy status
        <select className="field font-normal" name="occupancyType" defaultValue={occupancyType ?? ""} required>
          <option value="" disabled>Select one</option><option value="landlord">Landlord / homeowner</option><option value="tenant">Tenant</option>
        </select>
      </label>
      <label className="text-sm font-semibold">Area or zone<input className="field font-normal" name="areaZone" defaultValue={areaZone ?? ""} minLength={2} maxLength={120} required /></label>
      <label className="text-sm font-semibold">House number or name<input className="field font-normal" name="houseNumber" defaultValue={houseNumber ?? ""} minLength={1} maxLength={80} required /></label>
      <label className="text-sm font-semibold">Flat or unit <span className="font-normal text-slate-500">(optional)</span><input className="field font-normal" name="flatUnit" defaultValue={flatUnit ?? ""} maxLength={80} /></label>
      </div>
      {state.error ? <p className="alert-error" role="alert">{state.error}</p> : null}
      {state.message ? <p className="alert-success" role="status">{state.message}</p> : null}
      <button className="button-primary justify-self-start" disabled={pending}>{pending ? "Verifying…" : "Location Verify"}</button>
    </form>
    <ConfirmDialog
      open={confirmOpen}
      title="Confirm this location in person"
      description="Only continue after you have physically confirmed the resident's area, house, optional flat or unit, and occupancy status. Your name and time will be recorded."
      confirmLabel="Confirm location"
      onClose={() => setConfirmOpen(false)}
      onConfirm={() => {
        setConfirmOpen(false);
        confirmed.current = true;
        formRef.current?.requestSubmit();
      }}
    />
  </>;
}
