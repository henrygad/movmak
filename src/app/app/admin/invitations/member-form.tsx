"use client";

import { useActionState, useRef, useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import type { MembershipStatus, OrganizationRole } from "@/lib/auth/access";
import { updateMembership, type MemberActionState } from "./actions";

const initial: MemberActionState = { error: null, message: null };

type MemberFormProps = {
  id: string;
  role: OrganizationRole;
  status: MembershipStatus;
  disabled: boolean;
  activationBlocked?: boolean;
};

export function MemberForm({ id, role, status, disabled, activationBlocked = false }: MemberFormProps) {
  const [state, action, pending] = useActionState(updateMembership, initial);
  const [selectedStatus, setSelectedStatus] = useState(status);
  const [lostPhoneReport, setLostPhoneReport] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const confirmed = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);

  return <>
    <form ref={formRef} action={action} className="flex flex-wrap items-end gap-3" onSubmit={(event) => {
      if (confirmed.current) { confirmed.current = false; return; }
      event.preventDefault();
      setConfirmOpen(true);
    }}>
      <input type="hidden" name="membershipId" value={id} />
      <input type="hidden" name="role" value={role} />
      <div><p className="text-xs font-semibold">Role</p><p className="mt-2 rounded-lg bg-slate-100 px-3 py-2 text-sm font-semibold capitalize text-slate-700">{role === "host" ? "resident" : role}</p></div>
      <label className="text-xs font-semibold">Status<select className="field mt-1 min-w-36" name="status" value={selectedStatus} onChange={(event) => { const nextStatus = event.target.value as MembershipStatus; setSelectedStatus(nextStatus); if (nextStatus !== "suspended") setLostPhoneReport(false); }} disabled={disabled}><option value="active">Active</option><option value="suspended">Suspended</option><option value="revoked">Revoked</option></select></label>
      <button className="button-secondary" disabled={disabled || pending || (selectedStatus === "active" && activationBlocked)}>{pending ? "Saving…" : "Save status"}</button>
      {disabled ? <p className="w-full text-xs text-slate-500">You cannot change your own membership.</p> : <p className="w-full text-xs text-slate-500">Roles are permanent. Create another account if a person needs a different role.</p>}
      {role === "host" && selectedStatus === "suspended" ? <div className="w-full rounded-xl border border-slate-200 p-3">
        <label className="flex items-start gap-2 text-sm font-semibold text-slate-800"><input checked={lostPhoneReport} className="mt-1 size-4 accent-emerald-700" name="lostPhoneReport" onChange={(event) => setLostPhoneReport(event.target.checked)} type="checkbox" />Record that this resident reported a lost or stolen phone or number</label>
        {lostPhoneReport ? <label className="mt-3 block text-sm font-semibold">Report details<textarea className="field mt-1 min-h-24 font-normal" maxLength={2000} minLength={10} name="lostPhoneDetails" required /></label> : null}
      </div> : null}
      {role === "host" && status === "suspended" && selectedStatus === "active" ? <p className="w-full text-xs font-semibold text-amber-800">For a lost-phone report, restore access through the in-person verification form in Security reports. Restore only this member; family accounts stay separate.</p> : null}
      {selectedStatus === "active" && activationBlocked ? <p className="w-full text-xs font-semibold text-amber-800">Security must verify the changed household details before administrator reapproval.</p> : null}
      {state.error ? <p className="alert-error w-full text-sm" role="alert">{state.error}</p> : null}
      {state.message ? <p className="alert-success w-full text-sm" role="status">{state.message}</p> : null}
    </form>
    <ConfirmDialog
      open={confirmOpen}
      title={`Set this membership to ${selectedStatus}?`}
      description={lostPhoneReport ? "This records the reported phone loss and suspends only this resident. An administrator must later complete the in-person identity check before Movmak allows restoration." : selectedStatus === "active" && role === "host" && status === "suspended" ? "Confirm that this resident was verified in person and can sign in with a recovered number or existing Google account. Only this membership will be restored." : selectedStatus === "active" ? "This member will regain the actions allowed by their permanent role." : "This member will immediately lose active organization access."}
      confirmLabel="Update membership"
      dangerous={selectedStatus !== "active"}
      onClose={() => setConfirmOpen(false)}
      onConfirm={() => { setConfirmOpen(false); confirmed.current = true; formRef.current?.requestSubmit(); }}
    />
  </>;
}
