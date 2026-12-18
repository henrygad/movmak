"use client";

import Image from "next/image";
import QRCode from "qrcode";
import { useCallback, useEffect, useState, useTransition } from "react";
import { getResidentPass } from "./pass-actions";
import { downloadQrImage, shareQrImage } from "@/lib/qr/share-image";
import {
  emptyResidentPassState,
  type ResidentPassState,
} from "@/lib/resident-access/pass-state";

export function ResidentPassPanel({
  residentName,
  residentAddress,
  memberKind,
}: {
  residentName: string;
  residentAddress: string;
  memberKind: string;
}) {
  const [state, setState] = useState<ResidentPassState>(emptyResidentPassState);
  const [qrResult, setQrResult] = useState<{ payload: string; image: string } | null>(null);
  const [countdownResult, setCountdownResult] = useState<{ expiresAt: string; seconds: number } | null>(null);
  const [pending, startTransition] = useTransition();
  const [qrFeedback, setQrFeedback] = useState<string | null>(null);

  const load = useCallback((refresh: boolean) => {
    startTransition(async () => setState(await getResidentPass(refresh)));
  }, []);

  useEffect(() => { load(false); }, [load]);

  useEffect(() => {
    if (!state.qrPayload) return;
    const payload = state.qrPayload;
    let active = true;
    QRCode.toDataURL(payload, {
      width: 360, margin: 2, errorCorrectionLevel: "M",
      color: { dark: "#0f172a", light: "#ffffff" },
    }).then((image) => { if (active) setQrResult({ payload, image }); })
      .catch(() => { if (active) setQrResult(null); });
    return () => { active = false; };
  }, [state.qrPayload]);

  useEffect(() => {
    if (!state.expiresAt) return;
    const expiresAt = state.expiresAt;
    const expiry = Date.parse(expiresAt);
    const update = () => setCountdownResult({ expiresAt, seconds: Math.max(0, Math.ceil((expiry - Date.now()) / 1000)) });
    const initial = window.setTimeout(update, 0);
    const interval = window.setInterval(update, 1000);
    return () => { window.clearTimeout(initial); window.clearInterval(interval); };
  }, [state.expiresAt]);

  useEffect(() => {
    if (!state.expiresAt || pending) return;
    const timeout = window.setTimeout(() => load(true), Math.max(1000, Date.parse(state.expiresAt) - Date.now() + 1000));
    return () => window.clearTimeout(timeout);
  }, [load, pending, state.expiresAt]);

  useEffect(() => {
    if (!state.credentialId || pending) return;
    const interval = window.setInterval(() => load(false), 15_000);
    return () => window.clearInterval(interval);
  }, [load, pending, state.credentialId]);

  const qrImage = qrResult?.payload === state.qrPayload ? qrResult.image : null;
  const secondsLeft = countdownResult?.expiresAt === state.expiresAt ? countdownResult.seconds : null;
  const countdown = secondsLeft === null
    ? "Preparing..."
    : `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, "0")}`;
  const usable = Boolean(qrImage && secondsLeft !== null && secondsLeft > 0);

  return (
    <section className="card resident-pass-card" aria-labelledby="resident-pass-heading">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 id="resident-pass-heading" className="section-heading">Your pass</h2>
          <p className="mt-1 text-sm text-slate-600">Show this QR to Security.</p>
        </div>
        <div className="rounded-lg bg-slate-950 px-4 py-2 text-center text-white">
          <p className="text-[0.65rem] font-bold uppercase tracking-wider text-emerald-300">Renews in</p>
          <p className="mt-1 font-mono text-lg font-bold tabular-nums">{countdown}</p>
        </div>
      </div>
      {state.error ? <p className="alert-error mt-5" role="alert">{state.error}</p> : null}
      <div className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-center">
        <div className="mx-auto w-full max-w-52 rounded-xl border border-slate-200 bg-white p-2 text-center sm:max-w-64">
          {qrImage ? <Image unoptimized className="mx-auto h-auto w-full" src={qrImage} width={360} height={360} alt="Your temporary resident gate QR" /> : <div className="flex aspect-square items-center justify-center bg-slate-100 text-sm text-slate-500">{pending ? "Preparing secure QR..." : "QR unavailable"}</div>}
          <p className="mt-3 text-xs font-semibold text-slate-500">Temporary and one-time use</p>
          {qrImage ? <div className="mt-3 flex flex-wrap justify-center gap-2">
            <button className="button-secondary" type="button" onClick={() => void downloadQrImage(qrImage, "movmak-resident-pass.png")}>Download</button>
            <button className="button-secondary" type="button" onClick={async () => { try { const result = await shareQrImage(qrImage, "movmak-resident-pass.png", "Movmak resident pass"); setQrFeedback(result === "shared" ? "Pass shared." : "Sharing is unavailable. The QR image was downloaded."); } catch { setQrFeedback("Could not share the pass. Try downloading the QR image."); } }}>Share</button>
          </div> : null}
          {qrFeedback ? <p className="mt-2 text-xs text-slate-600" role="status">{qrFeedback}</p> : null}
        </div>
        <details>
          <summary className="cursor-pointer text-sm font-semibold text-emerald-800">Pass details and renewal</summary>
          <dl className="mt-3 grid gap-3 text-sm">
            <div><dt className="font-semibold text-slate-500">Resident</dt><dd className="mt-1 font-bold">{residentName}</dd></div>
            <div><dt className="font-semibold text-slate-500">House or unit</dt><dd className="mt-1">{residentAddress}</dd></div>
            <div><dt className="font-semibold text-slate-500">Member type</dt><dd className="mt-1 capitalize">{memberKind === "primary" ? "Primary resident" : "Family member"}</dd></div>
          </dl>
          <button className="button-secondary mt-3" type="button" disabled={pending} onClick={() => load(true)}>
            {pending ? "Preparing..." : "Replace pass now"}
          </button>
        </details>
      </div>
      <p className="mt-5 text-sm leading-6 text-amber-800">
        This QR proves access to your approved account, not physical identity. Do not share it. {usable ? "It expires after use or after five minutes." : "Wait for a fresh QR before approaching the gate."}
      </p>
    </section>
  );
}
