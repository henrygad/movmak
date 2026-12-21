"use client";

import { useActionState, useRef, useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { updateResidenceDetails, type MemberProfileState } from "@/app/app/member-profile-actions";

const initial: MemberProfileState = { error: null, message: null };

export function ResidenceDetailsForm({ residentStatus, occupancyType, areaZone, houseNumber, flatUnit, legacyAddress }: {
  residentStatus: string | null;
  occupancyType: string | null;
  areaZone: string | null;
  houseNumber: string | null;
  flatUnit: string | null;
  legacyAddress: string | null;
}) {
  const [state, action, pending] = useActionState(updateResidenceDetails, initial);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const confirmed = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);
  if (residentStatus === "household_member") return <section className="card mt-6"><p className="eyebrow">Residence details</p><h2 className="section-heading mt-2">Managed by your primary resident</h2><p className="copy">Family members have separate accounts but share the primary resident&apos;s household address. If the primary resident changes it, all household accounts pause until Security verifies the new address and an administrator approves it. The shared address then updates for the household.</p></section>;

  return <><form ref={formRef} action={action} className="card mt-6" onSubmit={(event) => {
    if (confirmed.current) { confirmed.current = false; return; }
    event.preventDefault();
    if (!formRef.current?.reportValidity()) return;
    setConfirmOpen(true);
  }}>
    <p className="eyebrow">Residence details</p><h2 className="section-heading mt-2">Address and occupancy</h2>
    <p className="copy">Changing your address pauses your account and every linked family account while Security verifies the new address and an administrator approves it. Approval updates the shared household address and restores the household accounts that were paused for this review.</p>
    {state.error ? <p className="alert-error mt-5" role="alert">{state.error}</p> : null}{state.message ? <p className="alert-success mt-5" role="status">{state.message}</p> : null}
    <div className="mt-5 grid gap-4 sm:grid-cols-2">
      <label className="text-sm font-semibold">Resident type<input className="field font-normal" value="Primary resident" readOnly disabled /><span className="mt-2 block text-xs font-normal text-slate-500">Family-member status is assigned through a family invitation.</span></label>
      <OccupancyStatusSelect key={occupancyType} savedValue={occupancyType} />
      <label className="text-sm font-semibold">Area or zone<input className="field font-normal" name="areaZone" defaultValue={areaZone ?? ""} minLength={2} maxLength={120} required /></label>
      <label className="text-sm font-semibold">House number or name<input className="field font-normal" name="houseNumber" defaultValue={houseNumber ?? ""} minLength={1} maxLength={80} required /></label>
      <label className="text-sm font-semibold">Flat or unit <span className="font-normal text-slate-500">(optional)</span><input className="field font-normal" name="flatUnit" defaultValue={flatUnit ?? ""} maxLength={80} /></label>
      {legacyAddress && !areaZone ? <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 sm:col-span-2">Legacy address: {legacyAddress}. Enter the structured address above.</p> : null}
    </div>
    <button className="button-primary mt-6" disabled={pending}>{pending ? "Saving…" : "Save residence details"}</button>
  </form><ConfirmDialog open={confirmOpen} title="Save residence details?" description="If approved details changed, your account and every linked family account pause until Security verifies the new address and an administrator approves the shared household update." confirmLabel="Save residence details" onClose={() => setConfirmOpen(false)} onConfirm={() => { setConfirmOpen(false); confirmed.current = true; formRef.current?.requestSubmit(); }} /></>;
}

function OccupancyStatusSelect({ savedValue }: { savedValue: string | null }) {
  const [value, setValue] = useState(savedValue === "landlord" || savedValue === "tenant" ? savedValue : "");

  return (
    <label className="text-sm font-semibold">
      Occupancy status
      <select className="field font-normal" name="occupancyType" value={value} onChange={(event) => setValue(event.target.value)} required>
        <option value="" disabled>Select one</option>
        <option value="landlord">Landlord / homeowner</option>
        <option value="tenant">Tenant</option>
      </select>
    </label>
  );
}
