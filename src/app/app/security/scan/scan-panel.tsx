"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { checkOutVisitByQr, decideQrVisit, processQr, type GateDecision, type QrProcessResult, type VisitorArrivalMode } from "../actions";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

const emptyResult: QrProcessResult = {
  error: null,
  message: null,
  visit: null,
  resultingStatus: null,
};

export function ScanPanel({ gates, payload, onDismiss }: { gates: { gate_id: string; gate_name: string; is_active: boolean }[]; payload: string; onDismiss: () => void }) {
  const [result, setResult] = useState(emptyResult);
  const [decision, setDecision] = useState<GateDecision | "checkout" | null>(null);
  const [admittedCompanions, setAdmittedCompanions] = useState<number | "">(0);
  const [denialReason, setDenialReason] = useState("resident_unavailable");
  const [reviewNote, setReviewNote] = useState("");
  const [arrivalMode, setArrivalMode] = useState<VisitorArrivalMode | "">("");
  const [gateId, setGateId] = useState(gates[0]?.gate_id ?? "");
  const [pending, startTransition] = useTransition();
  const scanLocked = useRef(false);

  useEffect(() => {
    if (scanLocked.current) return;
    scanLocked.current = true;
    setReviewNote("");
    setDenialReason("resident_unavailable");
    setResult(emptyResult);
    startTransition(async () => {
      try {
        const next = await processQr(payload);
        setResult(next);
        setAdmittedCompanions(next.visit?.declared_companion_count ?? 0);
        setArrivalMode("");
      } catch {
        setResult({ ...emptyResult, error: "The QR could not be checked. Try scanning again." });
      } finally {
        scanLocked.current = false;
      }
    });
  }, [payload, startTransition]);

  return (
    <div className="grid gap-6">
      {!result.visit && result.error ? <div className="alert-error" role="alert">{result.error}<button className="link-button ml-3" type="button" onClick={onDismiss}>Try another pass</button></div> : null}
      {result.visit ? (
        <Dialog open onOpenChange={(open) => { if (!open && !pending) { setResult(emptyResult); setDecision(null); onDismiss(); } }}>
        <DialogContent className="visit-scan-dialog">
          <div className="shrink-0 border-b border-slate-200 p-4 sm:px-6">
          <p className="eyebrow">Verified visit</p>
          <DialogTitle className="mt-1 pr-10 text-xl font-semibold [overflow-wrap:anywhere]">{result.visit.visitor_name}</DialogTitle>
          <DialogDescription className="mt-2 text-sm text-slate-600">{result.visit.visit_reference} · {result.resultingStatus ?? result.visit.visit_status}</DialogDescription>
          {result.error ? <p className="alert-error mt-2" role="alert">{result.error}</p> : null}
          {result.message ? <p className="mt-2 text-sm text-emerald-800" role="status">{result.message}</p> : null}
          </div>
          <div className="min-h-0 overflow-y-auto p-4 sm:px-6">
          <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
            <div><dt className="text-sm text-slate-500">Visitor phone</dt><dd>{result.visit.visitor_phone || "Not provided"}</dd></div>
            <div><dt className="text-sm text-slate-500">Resident</dt><dd>{result.visit.host_name}</dd></div>
            <div><dt className="text-sm text-slate-500">Resident phone</dt><dd>{result.visit.host_phone || "Not provided"}</dd></div>
            <div className="col-span-2"><dt className="text-sm text-slate-500">Resident house or unit</dt><dd>{result.visit.host_address || "Not provided"}</dd></div>
            <div><dt className="text-sm text-slate-500">Purpose</dt><dd>{result.visit.purpose}</dd></div>
            <div><dt className="text-sm text-slate-500">Resident authorized</dt><dd>{result.visit.authorized_companion_count} companions</dd></div>
            <div><dt className="text-sm text-slate-500">Visitor declared</dt><dd>{result.visit.declared_companion_count} companions</dd></div>
            <div><dt className="text-sm text-slate-500">Invitation type</dt><dd>{result.visit.authorization_source === "resident_direct" ? "Resident-created QR" : result.visit.authorization_source === "public_link" ? "Visitor registration link" : "Existing invitation"}</dd></div>
          </dl>
          <details className="mt-2 text-sm"><summary className="cursor-pointer font-medium text-emerald-800">More visitor details</summary>
            <dl className="mt-2 grid grid-cols-2 gap-2">
            <div><dt>Visitor phone</dt><dd>{result.visit.visitor_phone || "Not provided"}</dd></div>
            <div><dt>Resident phone</dt><dd>{result.visit.host_phone || "Not provided"}</dd></div>
            <div><dt>Companions declared</dt><dd>{result.visit.declared_companion_count}</dd></div>
            <div><dt>Companions authorized</dt><dd>{result.visit.authorized_companion_count}</dd></div>
            <div><dt>Invitation type</dt><dd>{result.visit.authorization_source === "resident_direct" ? "Resident-created QR" : result.visit.authorization_source === "public_link" ? "Visitor registration link" : "Existing invitation"}</dd></div>
            </dl>
          </details>
          {result.visit.possible_restriction_match ? <p className="alert-error mt-5" role="alert">Possible access-restriction match. Review carefully. This is a warning, not an identity confirmation. Add a review note before allowing entry.</p> : null}
          <label className="mt-5 block text-sm font-semibold">Gate
            <select className="field font-normal" value={gateId} onChange={(event) => setGateId(event.target.value)} required>
              <option value="" disabled>Select the gate</option>
              {gates.map((gate) => <option key={gate.gate_id} value={gate.gate_id}>{gate.gate_name}</option>)}
            </select>
            <span className="mt-1 block text-xs font-normal text-slate-500">This gate will be saved on the visitor record.</span>
          </label>
          {result.visit.visit_status === "expected" && !result.resultingStatus ? <div className="mt-6 grid gap-4">
            <label className="text-sm font-semibold">Companions admitted<input className="field font-normal" type="number" min={0} max={result.visit.authorized_companion_count} value={admittedCompanions} onChange={(event) => setAdmittedCompanions(event.target.value === "" ? "" : Number(event.target.value))} /><span className="mt-1 block text-xs font-normal text-slate-500">You may admit fewer people, but never more than the resident authorized.</span></label>
            <fieldset>
              <legend className="text-sm font-semibold">How did the visitor arrive?</legend>
              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                <label className="flex items-center gap-3 rounded-xl border border-slate-200 p-4 text-sm font-medium"><input type="radio" name="arrival-mode" checked={arrivalMode === "on_foot"} onChange={() => setArrivalMode("on_foot")} /> On foot</label>
                <label className="flex items-center gap-3 rounded-xl border border-slate-200 p-4 text-sm font-medium"><input type="radio" name="arrival-mode" checked={arrivalMode === "vehicle"} onChange={() => setArrivalMode("vehicle")} /> In a vehicle</label>
              </div>
              <span className="mt-2 block text-xs text-slate-500">No visitor plate number is collected.</span>
            </fieldset>
            <label className="text-sm font-semibold">Security review note {result.visit.possible_restriction_match ? "(required to allow)" : "(optional)"}<textarea className="field min-h-24 font-normal" maxLength={1000} value={reviewNote} onChange={(event) => setReviewNote(event.target.value)} /></label>
            <label className="text-sm font-semibold">Reason if denied<select className="field font-normal" value={denialReason} onChange={(event) => setDenialReason(event.target.value)}><option value="resident_unavailable">Resident unavailable</option><option value="resident_declined">Resident declined</option><option value="identity_concern">Identity concern</option><option value="access_restriction">Access restriction</option><option value="unexpected_companions">Unexpected companions</option><option value="other">Other</option></select></label>
          </div> : null}
          </div>
          <div className="flex shrink-0 flex-wrap gap-2 border-t border-slate-200 p-3 sm:px-6">
            {result.visit.visit_status === "expected" && !result.resultingStatus ? <>
              <button className="button-primary" type="button" disabled={pending || !gateId || !arrivalMode || admittedCompanions === ""} onClick={() => setDecision("allowed")}>Allow entry</button>
              <button className="button-secondary" type="button" disabled={pending} onClick={() => setDecision("contact_resident")}>Contact resident</button>
              <button className="button-secondary" type="button" disabled={pending} onClick={() => setDecision("denied")}>Deny entry</button>
            </> : null}
            {result.visit.visit_status === "inside" && !result.resultingStatus ? <button className="button-primary" type="button" disabled={pending || !gateId} onClick={() => setDecision("checkout")}>Check visitor out by QR</button> : null}
            {pending ? <p className="self-center text-sm" role="status">Saving gate action…</p> : null}
            {result.resultingStatus ? <button className="button-primary" type="button" onClick={() => { setResult(emptyResult); onDismiss(); }}>Done</button> : null}
          </div>
        </DialogContent>
        </Dialog>
      ) : null}
      <ConfirmDialog open={decision !== null} title={decision === "allowed" ? "Allow this visitor to enter?" : decision === "denied" ? "Deny this visitor entry?" : decision === "checkout" ? "Check this visitor out?" : "Contact the resident?"} description="This action will be recorded with your Security account." confirmLabel="Confirm action" onClose={() => setDecision(null)} onConfirm={() => {
        const chosen = decision;
        setDecision(null);
        if (!chosen || !payload || !result.visit) return;
        startTransition(async () => {
          if (chosen === "checkout") {
            const outcome = await checkOutVisitByQr(payload, gateId);
            setResult((current) => ({ ...current, error: outcome.error, message: outcome.message, resultingStatus: outcome.error ? null : "left" }));
            return;
          }
          setResult(await decideQrVisit({ payload, decision: chosen, admittedCompanionCount: admittedCompanions === "" ? 0 : admittedCompanions, reasonCategory: chosen === "denied" ? denialReason : undefined, confidentialNote: reviewNote, arrivalMode: chosen === "allowed" ? arrivalMode || undefined : undefined, gateId }));
        });
      }} />
    </div>
  );
}
