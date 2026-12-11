"use client";

import type { IScannerError } from "@yudiel/react-qr-scanner";
import dynamic from "next/dynamic";
import { useRef, useState, useTransition } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { cameraErrorMessage } from "@/lib/visits/camera-error";
import {
  previewResidentAccess,
  recordResidentAccess,
  type ResidentAccessPreview,
} from "../actions";

const Scanner = dynamic(
  () => import("@yudiel/react-qr-scanner").then((module) => module.Scanner),
  { ssr: false, loading: () => <p className="p-6 text-center text-sm text-white">Starting camera...</p> },
);

type Direction = "entry" | "exit" | "denied";

export function ResidentAccessPanel({
  gates,
}: {
  gates: { gate_id: string; gate_name: string; is_active: boolean }[];
}) {
  const [cameraEnabled, setCameraEnabled] = useState(false);
  const [cameraAttempt, setCameraAttempt] = useState(0);
  const [manualQr, setManualQr] = useState("");
  const [resident, setResident] = useState<ResidentAccessPreview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [gateId, setGateId] = useState(gates[0]?.gate_id ?? "");
  const [reviewNote, setReviewNote] = useState("");
  const [direction, setDirection] = useState<Direction | null>(null);
  const [pending, startTransition] = useTransition();
  const scanLocked = useRef(false);

  function inspect(value: string) {
    if (scanLocked.current) return;
    scanLocked.current = true;
    setError(null); setMessage(null); setResident(null);
    setCameraEnabled(false);
    startTransition(async () => {
      try {
        const result = await previewResidentAccess(value);
        setError(result.error);
        setResident(result.resident);
      } finally {
        scanLocked.current = false;
      }
    });
  }

  function reset() {
    setResident(null); setError(null); setMessage(null); setReviewNote(""); setDirection(null); setManualQr("");
  }

  return (
    <div className="grid gap-6">
      <section className="card">
        <p className="eyebrow">Resident access</p>
        <h1 className="title">Verify a resident pass</h1>
        <p className="copy">Scan the resident QR. Verification never records movement automatically.</p>
        {!gates.length ? <p className="alert-error mt-5">No active gate is configured. Ask an administrator to activate a gate.</p> : null}
        {cameraEnabled ? (
          <div className="mt-6">
            <div className="overflow-hidden rounded-xl bg-slate-950">
              <Scanner
                key={cameraAttempt}
                paused={pending}
                allowMultiple
                scanDelay={1200}
                formats={["qr_code"]}
                constraints={{ facingMode: { ideal: "environment" } }}
                components={{ finder: true }}
                styles={{ container: { minHeight: "18rem" }, video: { minHeight: "18rem", objectFit: "cover" } }}
                onScan={(codes) => { const value = codes[0]?.rawValue; if (value) inspect(value); }}
                onError={(scannerError: IScannerError) => { setCameraEnabled(false); setError(cameraErrorMessage(scannerError.kind)); }}
              />
            </div>
            <button className="button-secondary mt-3" type="button" onClick={() => setCameraEnabled(false)}>Close camera</button>
          </div>
        ) : (
          <button className="button-primary mt-6" type="button" disabled={pending || !gates.length} onClick={() => { reset(); setCameraAttempt((value) => value + 1); setCameraEnabled(true); }}>Scan resident QR</button>
        )}
        <details className="mt-6 border-t border-slate-200 pt-5">
          <summary className="cursor-pointer text-sm font-semibold text-slate-700">Camera unavailable?</summary>
          <form className="mt-4" onSubmit={(event) => { event.preventDefault(); inspect(manualQr); }}>
            <label className="text-sm font-semibold">Paste the scanned Movmak QR value<textarea className="field min-h-24 font-mono text-xs" value={manualQr} onChange={(event) => setManualQr(event.target.value)} autoComplete="off" /></label>
            <p className="mt-2 text-xs text-slate-500">Use the device camera or another trusted QR scanner, then paste the complete Movmak value here.</p>
            <button className="button-secondary mt-3" disabled={pending || !manualQr.trim() || !gates.length}>{pending ? "Verifying..." : "Verify QR value"}</button>
          </form>
        </details>
      </section>

      {error ? <p className="alert-error" role="alert">{error}</p> : null}
      {message ? <p className="alert-success" role="status">{message}</p> : null}
      {resident ? (
        <section className="card">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div><p className="eyebrow">Verified resident account</p><h2 className="mt-2 text-2xl font-bold">{resident.resident_name}</h2></div>
            <span className="status-badge status-active">Active</span>
          </div>
          <dl className="mt-5 grid gap-4 sm:grid-cols-2">
            <div><dt className="text-sm font-semibold text-slate-500">House or unit</dt><dd className="mt-1">{resident.resident_address}</dd></div>
            <div><dt className="text-sm font-semibold text-slate-500">Member type</dt><dd className="mt-1 capitalize">{resident.member_kind === "primary" ? "Primary resident" : "Family member"}</dd></div>
            <div><dt className="text-sm font-semibold text-slate-500">Last recorded movement</dt><dd className="mt-1 capitalize">{resident.last_direction ?? "No previous movement"}</dd></div>
            <div><dt className="text-sm font-semibold text-slate-500">Last recorded time</dt><dd className="mt-1">{resident.last_event_at ? new Date(resident.last_event_at).toLocaleString("en-NG") : "Not available"}</dd></div>
          </dl>
          <p className="mt-4 text-sm text-slate-500">A valid pass proves access to an approved account. It does not independently prove physical identity.</p>
          {resident.possible_restriction_match ? <p className="alert-error mt-5">Possible access-restriction match. This is a warning, not an identity confirmation. Review carefully and add a note before recording entry.</p> : null}
          {resident.last_direction ? <p className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">If you choose <strong className="capitalize">{resident.last_direction}</strong> again, explain the missed or incorrect previous scan in the review note.</p> : null}
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-semibold">Gate<select className="field font-normal" value={gateId} onChange={(event) => setGateId(event.target.value)}>{gates.map((gate) => <option value={gate.gate_id} key={gate.gate_id}>{gate.gate_name}</option>)}</select></label>
            <label className="text-sm font-semibold">Security review note <span className="font-normal text-slate-500">(required for denial, duplicate direction, or restriction warning)</span><textarea className="field min-h-24 font-normal" maxLength={1000} value={reviewNote} onChange={(event) => setReviewNote(event.target.value)} /></label>
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <button className="button-primary" type="button" onClick={() => setDirection("entry")}>Record entering</button>
            <button className="button-secondary" type="button" onClick={() => setDirection("exit")}>Record leaving</button>
            <button className="button-secondary" type="button" onClick={() => setDirection("denied")}>Deny access</button>
            <button className="button-ghost" type="button" onClick={reset}>Cancel</button>
          </div>
        </section>
      ) : null}

      <ConfirmDialog
        open={direction !== null}
        title={direction === "entry" ? "Record this resident entering?" : direction === "exit" ? "Record this resident leaving?" : "Deny this resident access?"}
        description="The pass will expire immediately. This action and your Security account will be recorded."
        confirmLabel="Confirm gate action"
        onClose={() => setDirection(null)}
        onConfirm={() => {
          const chosen = direction;
          setDirection(null);
          if (!chosen || !resident) return;
          startTransition(async () => {
            const result = await recordResidentAccess({
              credentialId: resident.credential_id,
              direction: chosen,
              gateId,
              reviewNote,
            });
            setError(result.error); setMessage(result.message);
            if (!result.error) { setResident(null); setManualQr(""); setReviewNote(""); }
          });
        }}
      />
    </div>
  );
}
