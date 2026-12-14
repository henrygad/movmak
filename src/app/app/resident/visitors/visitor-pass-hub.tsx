"use client";

import type { ReactNode } from "react";
import { useCallback, useEffect, useState, useSyncExternalStore, useTransition } from "react";
import { getHostCredentials } from "@/app/app/host/actions";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { HostCredentialState } from "@/lib/host/current-credentials";

const subscribeToOrigin = () => () => {};
const getBrowserOrigin = (): string | null => window.location.origin;
const getServerOrigin = (): string | null => null;

export function VisitorPassHub({ initialState, allowedPurposes, maxAllowedCompanions, createPassForm }: {
  initialState: HostCredentialState;
  allowedPurposes: string[];
  maxAllowedCompanions: number;
  createPassForm: ReactNode;
}) {
  const [activeTab, setActiveTab] = useState("code");
  const [state, setState] = useState(initialState);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [copied, setCopied] = useState<"code" | "link" | null>(null);
  const [replaceConfirmOpen, setReplaceConfirmOpen] = useState(false);
  const [purpose, setPurpose] = useState(initialState.purpose ?? "");
  const [maxCompanionCount, setMaxCompanionCount] = useState(initialState.maxCompanionCount ?? 0);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [pending, startTransition] = useTransition();
  const origin = useSyncExternalStore(subscribeToOrigin, getBrowserOrigin, getServerOrigin);
  const invitationUrl = state.invitationPath && origin ? new URL(state.invitationPath, origin).toString() : null;

  const load = useCallback((refresh: boolean) => {
    setFeedback(null);
    startTransition(async () => {
      try {
        const next = await getHostCredentials(refresh, purpose, maxCompanionCount);
        setState(next);
        if (!next.error) setFeedback(refresh ? "Your new temporary pass is ready. The previous pass is no longer valid." : "Your temporary visitor pass is ready.");
      } catch {
        setState((previous) => ({ ...previous, error: "Your session may have expired. Sign in again and retry." }));
      }
    });
  }, [maxCompanionCount, purpose]);

  useEffect(() => {
    if (!state.expiresAt) return;
    const expiry = Date.parse(state.expiresAt);
    const update = () => setSecondsLeft(Math.max(0, Math.ceil((expiry - Date.now()) / 1000)));
    const initial = window.setTimeout(update, 0);
    const interval = window.setInterval(update, 1000);
    return () => { window.clearTimeout(initial); window.clearInterval(interval); };
  }, [state.expiresAt]);

  useEffect(() => {
    if (!state.expiresAt || state.error || pending) return;
    const timeout = window.setTimeout(() => load(false), Math.max(1000, Date.parse(state.expiresAt) - Date.now() + 1000));
    return () => window.clearTimeout(timeout);
  }, [state.expiresAt, state.error, pending, load]);

  async function copy(target: "code" | "link", label: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(target);
      setFeedback(`${label} copied.`);
      window.setTimeout(() => setCopied((current) => current === target ? null : current), 2000);
    } catch {
      setFeedback(`Could not copy the ${label.toLowerCase()}. Select it and copy manually.`);
    }
  }

  async function share() {
    if (!invitationUrl) return;
    try {
      if (navigator.share) {
        await navigator.share({ title: "Movmak visitor invitation", text: "Use this link to create your visitor pass.", url: invitationUrl });
        setFeedback("Invitation link shared.");
      } else {
        await copy("link", "Invitation link", invitationUrl);
      }
    } catch {
      setFeedback("Sharing was cancelled or unavailable.");
    }
  }

  const usable = Boolean(state.hostCode && invitationUrl && secondsLeft !== null && secondsLeft > 0);
  const countdown = secondsLeft === null ? "Checking time…" : `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, "0")}`;

  return <Tabs value={activeTab} onValueChange={setActiveTab}>
    <TabsList className="grid-cols-3 border-slate-200 bg-white/70 p-1.5 shadow-sm">
      <TabsTrigger className="text-slate-600 hover:bg-emerald-50 hover:text-emerald-800 data-[state=active]:bg-emerald-700 data-[state=active]:text-white" value="code">4-digit pass</TabsTrigger>
      <TabsTrigger className="text-slate-600 hover:bg-emerald-50 hover:text-emerald-800 data-[state=active]:bg-emerald-700 data-[state=active]:text-white" value="link">Invitation link</TabsTrigger>
      <TabsTrigger className="text-slate-600 hover:bg-emerald-50 hover:text-emerald-800 data-[state=active]:bg-emerald-700 data-[state=active]:text-white" value="create">Create QR pass</TabsTrigger>
    </TabsList>

    {activeTab !== "create" ? <section className="card" aria-labelledby="visitor-pass-heading">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div><p className="eyebrow">Temporary visitor pass</p><h2 id="visitor-pass-heading" className="section-heading mt-2">{activeTab === "code" ? "Four-digit visitor pass" : "Visitor invitation link"}</h2><p className="copy">Choose the visit reason and companion limit first. The four-digit pass and invitation link expire after five minutes.</p></div>
        <button className="button-primary shrink-0" type="button" onClick={() => state.hostCode ? setReplaceConfirmOpen(true) : load(false)} disabled={pending || !purpose}>{pending ? "Preparing…" : state.hostCode ? "Replace temporary pass" : "Get temporary pass"}</button>
      </div>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-semibold">Reason for visit<select className="field font-normal" value={purpose} onChange={(event) => setPurpose(event.target.value)} disabled={pending}><option value="" disabled>Choose a reason</option>{allowedPurposes.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
        <label className="text-sm font-semibold">Maximum companions<input className="field font-normal" type="number" min={0} max={maxAllowedCompanions} value={maxCompanionCount} onChange={(event) => setMaxCompanionCount(Number(event.target.value))} disabled={pending} /><span className="mt-1 block text-xs font-normal text-slate-500">Organization limit: {maxAllowedCompanions}</span></label>
      </div>
      {state.error ? <p className="alert-error mt-5" role="alert">{state.error}</p> : null}
      {feedback ? <p className="alert-success mt-5" role="status">{feedback}</p> : null}
      {state.hostCode && invitationUrl ? <div className="mt-6">
        {activeTab === "code" ? <div className="rounded-2xl bg-slate-950 p-6 text-white"><p className="text-xs font-bold uppercase tracking-widest text-emerald-300">Your four-digit pass</p><p className="mt-4 font-mono text-4xl font-black tracking-[0.22em]">{state.hostCode}</p><p className="mt-3 text-sm leading-6 text-slate-300">Send this pass to your visitor. They should show the pass to Security, who will verify it and manually review entry.</p><button className="mt-5 text-sm font-bold text-emerald-300 hover:text-emerald-200 disabled:opacity-50" type="button" disabled={!usable || pending} onClick={() => copy("code", "Four-digit pass", state.hostCode ?? "")}>{copied === "code" ? "Copied" : "Copy pass"}</button></div> : <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5"><p className="text-xs font-bold uppercase tracking-widest text-slate-500">Your invitation link</p><p className="mt-3 break-all text-sm leading-6 text-slate-700">{invitationUrl}</p><p className="mt-3 text-sm text-slate-600">Send this link to your visitor. They will register and receive a QR pass to show Security.</p><div className="mt-5 flex flex-wrap gap-2"><button className="button-secondary" type="button" disabled={!usable || pending} onClick={() => copy("link", "Invitation link", invitationUrl)}>{copied === "link" ? "Copied" : "Copy link"}</button><button className="button-secondary" type="button" disabled={!usable || pending} onClick={share}>Share link</button></div></div>}
        <p className="mt-4 text-sm font-medium text-amber-800" role="status">Reason: {state.purpose}. Maximum companions: {state.maxCompanionCount}. {usable ? `Your pass expires in ${countdown}.` : "This pass has expired. Replace it before sharing."}</p>
      </div> : <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center"><p className="font-semibold text-slate-800">No temporary visitor pass on this device</p><p className="mt-1 text-sm text-slate-500">Create one when you are ready. A new pass replaces one created on another device.</p></div>}
    </section> : null}

    <TabsContent className="data-[state=inactive]:hidden" forceMount value="create">{createPassForm}</TabsContent>
    <ConfirmDialog open={replaceConfirmOpen} title="Replace the current temporary pass?" description="The four-digit pass and invitation link already displayed will stop working immediately." confirmLabel="Replace pass" onClose={() => setReplaceConfirmOpen(false)} onConfirm={() => { setReplaceConfirmOpen(false); load(true); }} />
  </Tabs>;
}
