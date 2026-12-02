"use client";

import Image from "next/image";
import QRCode from "qrcode";
import { useCallback, useEffect, useState, useTransition } from "react";
import { getResidentPass } from "./pass-actions";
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
  const usable = Boolean(qrImage && state.code && secondsLeft !== null && secondsLeft > 0);

  return (
    <section className="card mt-6" aria-labelledby="resident-pass-heading">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="eyebrow">Resident access</p>
          <h2 id="resident-pass-heading" className="section-heading mt-2">Your gate pass</h2>
          <p className="copy">Show the QR or four-digit code to Security. Security records whether you are entering or leaving.</p>
        </div>
        <div className="rounded-lg bg-slate-950 px-4 py-2 text-center text-white">
          <p className="text-[0.65rem] font-bold uppercase tracking-wider text-emerald-300">Renews in</p>
          <p className="mt-1 font-mono text-lg font-bold tabular-nums">{countdown}</p>
        </div>
      </div>
      {state.error ? <p className="alert-error mt-5" role="alert">{state.error}</p> : null}
      <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:items-center">
        <div className="mx-auto w-full max-w-sm border border-slate-200 bg-white p-4 text-center">
          {qrImage ? <Image unoptimized className="mx-auto h-auto w-full" src={qrImage} width={360} height={360} alt="Your temporary resident gate QR" /> : <div className="flex aspect-square items-center justify-center bg-slate-100 text-sm text-slate-500">{pending ? "Preparing secure QR..." : "QR unavailable"}</div>}
          <p className="mt-3 text-xs font-semibold text-slate-500">Temporary and one-time use</p>
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500">Four-digit gate code</p>
          <p className="mt-3 font-mono text-5xl font-black tracking-[0.2em] text-slate-950">{state.code ?? "----"}</p>
          <dl className="mt-7 grid gap-4 border-t border-slate-200 pt-5 text-sm">
            <div><dt className="font-semibold text-slate-500">Resident</dt><dd className="mt-1 font-bold">{residentName}</dd></div>
            <div><dt className="font-semibold text-slate-500">House or unit</dt><dd className="mt-1">{residentAddress}</dd></div>
            <div><dt className="font-semibold text-slate-500">Member type</dt><dd className="mt-1 capitalize">{memberKind === "primary" ? "Primary resident" : "Family member"}</dd></div>
          </dl>
          <button className="button-secondary mt-6" type="button" disabled={pending} onClick={() => load(true)}>
            {pending ? "Preparing..." : "Replace pass now"}
          </button>
        </div>
      </div>
      <p className="mt-5 text-sm leading-6 text-amber-800">
        This pass proves access to your approved account, not physical identity. Do not share it. {usable ? "It expires after use or after five minutes." : "Wait for a fresh pass before approaching the gate."}
      </p>
    </section>
  );
}
