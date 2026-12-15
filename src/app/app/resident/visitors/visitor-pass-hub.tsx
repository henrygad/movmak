"use client";

import type { ReactNode } from "react";
import { useEffect, useState, useSyncExternalStore, useTransition } from "react";
import { getResidentHostCode, getResidentInvitationLink } from "@/app/app/host/actions";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { HostCodeState, VisitorInvitationState } from "@/lib/host/current-visitor-credentials";

const subscribeToOrigin = () => () => {};
const getBrowserOrigin = (): string | null => window.location.origin;
const getServerOrigin = (): string | null => null;

export function VisitorPassHub({ initialCode, initialInvitation, allowedPurposes, createPassForm }: {
  initialCode: HostCodeState;
  initialInvitation: VisitorInvitationState;
  allowedPurposes: string[];
  createPassForm: ReactNode;
}) {
  const [activeTab, setActiveTab] = useState("code");
  return <Tabs value={activeTab} onValueChange={setActiveTab}>
    <TabsList className="grid-cols-3 border-slate-200 bg-white/70 p-1.5 shadow-sm">
      <TabsTrigger className="text-slate-600 hover:bg-emerald-50 hover:text-emerald-800 data-[state=active]:bg-emerald-700 data-[state=active]:text-white" value="code">4-digit pass</TabsTrigger>
      <TabsTrigger className="text-slate-600 hover:bg-emerald-50 hover:text-emerald-800 data-[state=active]:bg-emerald-700 data-[state=active]:text-white" value="link">Invitation link</TabsTrigger>
      <TabsTrigger className="text-slate-600 hover:bg-emerald-50 hover:text-emerald-800 data-[state=active]:bg-emerald-700 data-[state=active]:text-white" value="create">Create QR pass</TabsTrigger>
    </TabsList>
    <TabsContent className="data-[state=inactive]:hidden" forceMount value="code"><HostCodePanel initialState={initialCode} allowedPurposes={allowedPurposes} /></TabsContent>
    <TabsContent className="data-[state=inactive]:hidden" forceMount value="link"><InvitationLinkPanel initialState={initialInvitation} allowedPurposes={allowedPurposes} /></TabsContent>
    <TabsContent className="data-[state=inactive]:hidden" forceMount value="create">{createPassForm}</TabsContent>
  </Tabs>;
}

function HostCodePanel({ initialState, allowedPurposes }: { initialState: HostCodeState; allowedPurposes: string[] }) {
  const [state, setState] = useState(initialState);
  const [purpose, setPurpose] = useState(initialState.purpose ?? "");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [replaceOpen, setReplaceOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const secondsLeft = useExpiryCountdown(state.expiresAt);
  const usable = Boolean(state.hostCode && secondsLeft !== null && secondsLeft > 0);

  function load(refresh: boolean) {
    setFeedback(null);
    startTransition(async () => {
      const next = await getResidentHostCode(refresh, purpose);
      setState(next);
      if (!next.error) setFeedback(refresh ? "Your new four-digit pass is ready. The previous code is no longer valid." : "Your four-digit pass is ready.");
    });
  }

  async function copy() {
    if (!state.hostCode) return;
    try { await navigator.clipboard.writeText(state.hostCode); setCopied(true); setFeedback("Four-digit pass copied."); window.setTimeout(() => setCopied(false), 2000); }
    catch { setFeedback("Could not copy the pass. Select it and copy manually."); }
  }

  return <section className="card" aria-labelledby="host-code-heading">
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start"><div><p className="eyebrow">Four-digit visitor pass</p><h2 id="host-code-heading" className="section-heading mt-2">Send a code to your visitor</h2><p className="copy">Choose why the visitor is coming. Security will record the visitor and companions at the gate.</p></div><button className="button-primary shrink-0" type="button" disabled={pending || !purpose} onClick={() => state.hostCode ? setReplaceOpen(true) : load(false)}>{pending ? "Preparing…" : state.hostCode ? "Replace code" : "Create code"}</button></div>
    <PurposeField allowedPurposes={allowedPurposes} purpose={purpose} pending={pending} onChange={setPurpose} />
    {state.error ? <p className="alert-error mt-5" role="alert">{state.error}</p> : null}{feedback ? <p className="alert-success mt-5" role="status">{feedback}</p> : null}
    {state.hostCode ? <div className="mt-6 rounded-2xl bg-slate-950 p-6 text-white"><p className="text-xs font-bold uppercase tracking-widest text-emerald-300">Your four-digit pass</p><p className="mt-4 font-mono text-4xl font-black tracking-[0.22em]">{state.hostCode}</p><p className="mt-3 text-sm text-slate-300">Reason: {state.purpose}. {usable ? `Expires in ${formatCountdown(secondsLeft)}.` : "This code has expired."}</p><button className="mt-5 text-sm font-bold text-emerald-300 hover:text-emerald-200 disabled:opacity-50" type="button" disabled={!usable || pending} onClick={copy}>{copied ? "Copied" : "Copy pass"}</button></div> : <EmptyCredential text="No four-digit visitor pass yet." />}
    <ConfirmDialog open={replaceOpen} title="Replace this four-digit pass?" description="Only the existing four-digit pass will stop working. Your invitation link will not change." confirmLabel="Replace code" onClose={() => setReplaceOpen(false)} onConfirm={() => { setReplaceOpen(false); load(true); }} />
  </section>;
}

function InvitationLinkPanel({ initialState, allowedPurposes }: { initialState: VisitorInvitationState; allowedPurposes: string[] }) {
  const [state, setState] = useState(initialState);
  const [purpose, setPurpose] = useState(initialState.purpose ?? "");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [replaceOpen, setReplaceOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const origin = useSyncExternalStore(subscribeToOrigin, getBrowserOrigin, getServerOrigin);
  const invitationUrl = state.invitationPath && origin ? new URL(state.invitationPath, origin).toString() : null;
  const secondsLeft = useExpiryCountdown(state.expiresAt);
  const usable = Boolean(invitationUrl && secondsLeft !== null && secondsLeft > 0);

  function load(refresh: boolean) {
    setFeedback(null);
    startTransition(async () => {
      const next = await getResidentInvitationLink(refresh, purpose);
      setState(next);
      if (!next.error) setFeedback(refresh ? "Your new invitation link is ready. The previous link is no longer valid." : "Your invitation link is ready.");
    });
  }

  async function copy() {
    if (!invitationUrl) return;
    try { await navigator.clipboard.writeText(invitationUrl); setCopied(true); setFeedback("Invitation link copied."); window.setTimeout(() => setCopied(false), 2000); }
    catch { setFeedback("Could not copy the link. Select it and copy manually."); }
  }
  async function share() {
    if (!invitationUrl) return;
    try { if (navigator.share) { await navigator.share({ title: "Movmak visitor invitation", text: "Use this link to create your visitor pass.", url: invitationUrl }); setFeedback("Invitation link shared."); } else await copy(); }
    catch { setFeedback("Sharing was cancelled or unavailable."); }
  }

  return <section className="card" aria-labelledby="invitation-link-heading">
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start"><div><p className="eyebrow">Visitor invitation link</p><h2 id="invitation-link-heading" className="section-heading mt-2">Let your visitor create a pass</h2><p className="copy">Choose why the visitor is coming. The visitor will enter their details and choose companions within the organization limit.</p></div><button className="button-primary shrink-0" type="button" disabled={pending || !purpose} onClick={() => state.invitationPath ? setReplaceOpen(true) : load(false)}>{pending ? "Preparing…" : state.invitationPath ? "Replace link" : "Create link"}</button></div>
    <PurposeField allowedPurposes={allowedPurposes} purpose={purpose} pending={pending} onChange={setPurpose} />
    {state.error ? <p className="alert-error mt-5" role="alert">{state.error}</p> : null}{feedback ? <p className="alert-success mt-5" role="status">{feedback}</p> : null}
    {invitationUrl ? <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-5"><p className="text-xs font-bold uppercase tracking-widest text-slate-500">Your invitation link</p><p className="mt-3 break-all text-sm leading-6 text-slate-700">{invitationUrl}</p><p className="mt-3 text-sm text-slate-600">Reason: {state.purpose}. Visitor limit: {state.maxCompanionCount ?? 0} companions. {usable ? `Expires in ${formatCountdown(secondsLeft)}.` : "This link has expired."}</p><div className="mt-5 flex flex-wrap gap-2"><button className="button-secondary" type="button" disabled={!usable || pending} onClick={copy}>{copied ? "Copied" : "Copy link"}</button><button className="button-secondary" type="button" disabled={!usable || pending} onClick={share}>Share link</button></div></div> : <EmptyCredential text="No visitor invitation link yet." />}
    <ConfirmDialog open={replaceOpen} title="Replace this invitation link?" description="Only the existing invitation link will stop working. Your four-digit pass will not change." confirmLabel="Replace link" onClose={() => setReplaceOpen(false)} onConfirm={() => { setReplaceOpen(false); load(true); }} />
  </section>;
}

function PurposeField({ allowedPurposes, purpose, pending, onChange }: { allowedPurposes: string[]; purpose: string; pending: boolean; onChange: (value: string) => void }) {
  return <label className="mt-5 block text-sm font-semibold">Reason for visit<select className="field font-normal" value={purpose} onChange={(event) => onChange(event.target.value)} disabled={pending}><option value="" disabled>Choose a reason</option>{allowedPurposes.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>;
}

function EmptyCredential({ text }: { text: string }) {
  return <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center"><p className="font-semibold text-slate-800">{text}</p><p className="mt-1 text-sm text-slate-500">Choose a reason, then create it when you are ready.</p></div>;
}

function useExpiryCountdown(expiresAt: string | null) {
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  useEffect(() => {
    if (!expiresAt) return;
    const update = () => setSecondsLeft(Math.max(0, Math.ceil((Date.parse(expiresAt) - Date.now()) / 1000)));
    const initial = window.setTimeout(update, 0);
    const interval = window.setInterval(update, 1000);
    return () => { window.clearTimeout(initial); window.clearInterval(interval); };
  }, [expiresAt]);
  return secondsLeft;
}

function formatCountdown(seconds: number | null) {
  if (seconds === null) return "checking time";
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
