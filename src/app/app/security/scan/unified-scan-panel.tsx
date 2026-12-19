"use client";

import { useRef, useState } from "react";
import type { IScannerError } from "@yudiel/react-qr-scanner";
import { BackLink } from "@/components/back-link";
import { QrCameraScanner } from "@/components/qr-camera-scanner";
import { cameraErrorMessage } from "@/lib/visits/camera-error";
import { ResidentAccessPanel } from "../resident-access/resident-access-panel";
import { ScanPanel } from "./scan-panel";

type Gate = { gate_id: string; gate_name: string; is_active: boolean };
const residentQrPrefix = "movmak:resident-pass:v1:";

export function UnifiedScanPanel({ gates }: { gates: Gate[] }) {
  const [cameraEnabled, setCameraEnabled] = useState(false);
  const [cameraAttempt, setCameraAttempt] = useState(0);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [keepCameraReady, setKeepCameraReady] = useState(true);
  const [scannedPayload, setScannedPayload] = useState<string | null>(null);
  const [manualValue, setManualValue] = useState("");
  const scanLocked = useRef(false);

  function acceptPayload(value: string) {
    if (scanLocked.current || !value.trim()) return;
    scanLocked.current = true;
    setCameraError(null);
    setScannedPayload(value.trim());
    if (!keepCameraReady) setCameraEnabled(false);
  }

  function dismissResult() {
    setScannedPayload(null);
    setManualValue("");
    scanLocked.current = false;
  }

  function startCamera() {
    if (!window.isSecureContext) {
      setCameraError(cameraErrorMessage("insecure-context"));
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError(cameraErrorMessage("unsupported"));
      return;
    }
    setCameraError(null);
    setCameraAttempt((attempt) => attempt + 1);
    setCameraEnabled(true);
  }

  function handleCameraError(error: IScannerError) {
    setCameraEnabled(false);
    setCameraError(cameraErrorMessage(error.kind));
  }

  const isResidentQr = scannedPayload?.startsWith(residentQrPrefix) ?? false;

  return <main className="content-shell">
    <BackLink className="mb-5" href="/app/security" label="Back to gate desk" />
    <section className="card">
      <p className="eyebrow">One scanner for every pass</p>
      <h1 className="section-heading">Scan a pass</h1>
      <p className="copy">Use this camera for resident and visitor QR passes. Movmak identifies the pass type and opens the correct review.</p>
      {!gates.length ? <p className="alert-error mt-5">No active gate is configured. Ask an administrator to activate a gate.</p> : null}
      {cameraEnabled ? <div className="mt-5"><div className="overflow-hidden rounded-xl bg-slate-950"><QrCameraScanner attempt={cameraAttempt} paused={Boolean(scannedPayload)} onScan={acceptPayload} onError={handleCameraError} /></div><div className="mt-3 flex flex-wrap gap-3">{scannedPayload ? <button className="button-primary" type="button" onClick={dismissResult}>Scan next pass</button> : null}<button className="button-secondary" type="button" onClick={() => setCameraEnabled(false)}>Close camera</button></div></div> : <button className="button-primary mt-5" type="button" disabled={!gates.length} onClick={startCamera}>Open QR scanner</button>}
      <p className="mt-3 text-sm text-slate-600">Camera access requires a secure connection and permission. You can paste a Movmak QR value if the camera is unavailable.</p>
      <label className="mt-4 flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm font-semibold text-slate-800"><input type="checkbox" checked={keepCameraReady} onChange={(event) => setKeepCameraReady(event.target.checked)} /><span>Keep camera open between scans<span className="mt-1 block font-normal text-slate-500">The camera pauses while you review a pass, then resumes when you choose Scan next pass.</span></span></label>
      <form className="mt-5" onSubmit={(event) => { event.preventDefault(); acceptPayload(manualValue); }}><label className="text-sm font-semibold">Manual QR value<input className="field font-mono text-sm font-normal" value={manualValue} onChange={(event) => setManualValue(event.target.value)} autoComplete="off" /></label><button className="button-secondary mt-3" disabled={!manualValue.trim() || Boolean(scannedPayload)}>Check QR value</button></form>
      {cameraError ? <p className="alert-error mt-4" role="alert">{cameraError}</p> : null}
    </section>

    {scannedPayload && isResidentQr ? <ResidentAccessPanel gates={gates} payload={scannedPayload} onDismiss={dismissResult} /> : null}
    {scannedPayload && !isResidentQr ? <ScanPanel gates={gates} payload={scannedPayload} onDismiss={dismissResult} /> : null}
  </main>;
}
