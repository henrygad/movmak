"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { announceActionToast } from "@/components/action-toast-bridge";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import {
  previewResidentAccess,
  recordResidentAccess,
  type ResidentAccessPreview,
} from "../actions";

type Direction = "entry" | "exit" | "denied";

export function ResidentAccessPanel({
  gates,
  payload,
  onDismiss,
}: {
  gates: { gate_id: string; gate_name: string; is_active: boolean }[];
  payload: string;
  onDismiss: () => void;
}) {
  const [resident, setResident] = useState<ResidentAccessPreview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [gateId, setGateId] = useState(gates[0]?.gate_id ?? "");
  const [reviewNote, setReviewNote] = useState("");
  const [confirmDenial, setConfirmDenial] = useState(false);
  const [pending, startTransition] = useTransition();
  const scanLocked = useRef(false);

  useEffect(() => {
    if (scanLocked.current) return;
    scanLocked.current = true;
    setError(null);
    setResident(null);
    startTransition(async () => {
      try {
        const result = await previewResidentAccess(payload);
        setError(result.error);
        setResident(result.resident);
      } catch {
        setError("This resident pass could not be checked. Try another pass.");
      } finally {
        scanLocked.current = false;
      }
    });
  }, [payload, startTransition]);

  function submitAccess(direction: Direction) {
    if (!resident || pending) return;
    setError(null);
    startTransition(async () => {
      try {
        const result = await recordResidentAccess({
          credentialId: resident.credential_id,
          direction,
          gateId,
          reviewNote,
        });
        if (result.error) {
          setError(result.error);
          announceActionToast(result.error, "error");
          return;
        }
        announceActionToast(result.message ?? "Resident access recorded.");
        onDismiss();
      } catch {
        const message = "The resident access action could not be saved. Try again.";
        setError(message);
        announceActionToast(message, "error");
      }
    });
  }

  function reset() {
    setResident(null); setError(null); setReviewNote(""); setConfirmDenial(false); onDismiss();
  }

  return (
    <div className="grid gap-4">
      {!resident && error ? <p className="alert-error" role="alert">{error}<button className="link-button ml-3" type="button" onClick={onDismiss}>Try another pass</button></p> : null}
      {resident ? (
        <Dialog open onOpenChange={(open) => { if (!open && !pending) reset(); }}>
        <DialogContent className="visit-scan-dialog">
        <div className="shrink-0 border-b border-slate-200 p-4 sm:px-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div><p className="eyebrow">Verified resident account</p><DialogTitle className="mt-2 text-2xl font-bold">{resident.resident_name}</DialogTitle><DialogDescription>Review the resident and select a gate action.</DialogDescription></div>
            <span className="status-badge status-active">Active</span>
          </div>
        </div>
        <div className="min-h-0 overflow-y-auto p-4 sm:px-6">
          <dl className="mt-5 grid gap-4 sm:grid-cols-2">
            <div><dt className="text-sm font-semibold text-slate-500">House or unit</dt><dd className="mt-1">{resident.resident_address}</dd></div>
            <div><dt className="text-sm font-semibold text-slate-500">Member type</dt><dd className="mt-1 capitalize">{resident.member_kind === "primary" ? "Primary resident" : "Family member"}</dd></div>
            <div><dt className="text-sm font-semibold text-slate-500">Last recorded movement</dt><dd className="mt-1 capitalize">{resident.last_direction ?? "No previous movement"}</dd></div>
            <div><dt className="text-sm font-semibold text-slate-500">Last recorded time</dt><dd className="mt-1">{resident.last_event_at ? new Date(resident.last_event_at).toLocaleString("en-NG") : "Not available"}</dd></div>
          </dl>
          <p className="mt-4 text-sm text-slate-500">A valid pass proves access to an approved account. It does not independently prove physical identity.</p>
          {resident.possible_restriction_match ? <p className="alert-error mt-5">Possible access-restriction match. This is a warning, not an identity confirmation. Review carefully and add a note before recording entry.</p> : null}
          {resident.last_direction ? <p className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">If you choose <strong className="capitalize">{resident.last_direction}</strong> again, explain the missed or incorrect previous scan in the review note.</p> : null}
          {error ? <p className="alert-error mt-5" role="alert">{error}</p> : null}
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-semibold">Gate<select className="field font-normal" value={gateId} onChange={(event) => setGateId(event.target.value)}>{gates.map((gate) => <option value={gate.gate_id} key={gate.gate_id}>{gate.gate_name}</option>)}</select></label>
            <label className="text-sm font-semibold">Security review note <span className="font-normal text-slate-500">(required for denial, duplicate direction, or restriction warning)</span><textarea className="field min-h-24 font-normal" maxLength={1000} value={reviewNote} onChange={(event) => setReviewNote(event.target.value)} /></label>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2 border-t border-slate-200 p-3 sm:px-6">
            <button className="button-primary" type="button" disabled={pending || !gateId} onClick={() => submitAccess("entry")}>{pending ? "Recording…" : "Record entering"}</button>
            <button className="button-secondary" type="button" disabled={pending || !gateId} onClick={() => submitAccess("exit")}>Record leaving</button>
            <button className="button-secondary" type="button" disabled={pending || !gateId} onClick={() => setConfirmDenial(true)}>Deny access</button>
            <button className="button-ghost" type="button" onClick={reset}>Cancel</button>
        </div>
        </DialogContent>
        </Dialog>
      ) : null}

      <ConfirmDialog
        open={confirmDenial}
        title="Deny this resident access?"
        description="The pass will expire immediately. This action and your Security account will be recorded."
        confirmLabel="Confirm denial"
        onClose={() => setConfirmDenial(false)}
        onConfirm={() => {
          setConfirmDenial(false);
          submitAccess("denied");
        }}
      />
    </div>
  );
}
