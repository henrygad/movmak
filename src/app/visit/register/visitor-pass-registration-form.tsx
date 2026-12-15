"use client";

import Image from "next/image";
import { useActionState, useRef, useState } from "react";
import { CheckCircle2, Download, LoaderCircle, Phone, Printer, Share2, ShieldCheck, UserRound, UsersRound } from "lucide-react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { registerVisitor, type RegistrationState } from "./actions";

const emptyState: RegistrationState = { error: null, visitReference: null, qrDataUrl: null, organization: null };
type InvitationIdentity = { name: string; logoUrl: string | null; hostName: string | null };

function localPhoneDigits(value: string) {
  let digits = value.replace(/\D/g, "");
  if (digits.startsWith("234")) digits = digits.slice(3);
  if (digits.startsWith("0")) digits = digits.slice(1);
  return digits.slice(0, 10);
}

export function VisitorPassRegistrationForm({ token, initialState = emptyState, idempotencyKey, purpose = "", maxCompanionCount = 0, invitation }: {
  token: string;
  initialState?: RegistrationState;
  idempotencyKey?: string;
  purpose?: string;
  maxCompanionCount?: number;
  invitation?: InvitationIdentity;
}) {
  const [state, action, pending] = useActionState(registerVisitor, initialState);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [fullName, setFullName] = useState("");
  const [phoneLocal, setPhoneLocal] = useState("");
  const [phoneConfirmationLocal, setPhoneConfirmationLocal] = useState("");
  const [phoneConfirmationError, setPhoneConfirmationError] = useState<string | null>(null);
  const [companionCount, setCompanionCount] = useState(0);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const confirmedSubmission = useRef(false);
  const phone = phoneLocal ? `+234${phoneLocal}` : "";
  const phoneConfirmation = phoneConfirmationLocal ? `+234${phoneConfirmationLocal}` : "";

  async function sharePass() {
    if (!state.qrDataUrl || !state.visitReference) return;
    try {
      const blob = await (await fetch(state.qrDataUrl)).blob();
      const file = new File([blob], `movmak-${state.visitReference}.png`, { type: "image/png" });
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({ title: `Movmak visitor pass ${state.visitReference}`, text: "Show this pass to Security at the gate.", files: [file] });
        setFeedback("Visitor pass shared.");
      } else setFeedback("Sharing is unavailable here. Download the pass instead.");
    } catch {
      setFeedback("Sharing was cancelled or unavailable.");
    }
  }

  if (state.visitReference && state.qrDataUrl) {
    const organization = state.organization ?? (invitation ? { name: invitation.name, logoUrl: invitation.logoUrl } : null);
    return <Card className="w-full gap-0 border-white/90 bg-white/80 py-0 shadow-[0_24px_80px_rgba(25,38,29,0.13)] ring-black/5 backdrop-blur-2xl print:border-0 print:shadow-none">
      <CardHeader className="items-center border-b border-black/5 px-5 py-6 text-center sm:px-8">
        {organization ? <OrganizationIdentity name={organization.name} logoUrl={organization.logoUrl} /> : <div className="wordmark justify-center"><span>Movmak</span></div>}
        <span className="mt-5 grid size-12 place-items-center rounded-full bg-emerald-100 text-emerald-700"><CheckCircle2 className="size-6" /></span>
        <p className="eyebrow mt-3">Visitor pass ready</p>
        <CardTitle className="text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">Show your pass to Security</CardTitle>
        <p className="max-w-md text-sm leading-6 text-slate-600">Keep this pass ready when you arrive at the gate.</p>
      </CardHeader>
      <CardContent className="px-5 py-6 sm:px-8">
        <div className="mx-auto max-w-sm rounded-3xl border border-slate-200 bg-white p-4 shadow-sm print:border-0 print:shadow-none"><Image unoptimized width={640} height={640} className="h-auto w-full" src={state.qrDataUrl} alt={`Visitor pass for ${state.visitReference}`} /></div>
        <div className="mx-auto mt-5 max-w-sm rounded-2xl bg-slate-100/80 p-4 text-center"><p className="text-xs font-bold uppercase tracking-[0.14em] text-slate-500">Visit ID</p><p className="mt-1 font-mono text-lg font-black text-slate-950">{state.visitReference}</p></div>
        {feedback ? <p className="alert-success mt-5 print:hidden" role="status">{feedback}</p> : null}
      </CardContent>
      <CardFooter className="flex-col gap-3 border-t border-black/5 bg-slate-50/70 p-5 sm:flex-row sm:justify-center sm:p-6 print:hidden">
        <Button asChild className="h-11 w-full rounded-xl bg-emerald-700 px-5 font-bold text-white hover:bg-emerald-800 sm:w-auto"><a href={state.qrDataUrl} download={`movmak-${state.visitReference}.png`}><Download />Download pass</a></Button>
        <Button className="h-11 w-full rounded-xl sm:w-auto" variant="outline" type="button" onClick={() => window.print()}><Printer />Print pass</Button>
        <Button className="h-11 w-full rounded-xl sm:w-auto" variant="outline" type="button" onClick={sharePass}><Share2 />Share pass</Button>
      </CardFooter>
    </Card>;
  }

  return <>
    <Card className="w-full gap-0 border-white/90 bg-white/80 py-0 shadow-[0_24px_80px_rgba(25,38,29,0.13)] ring-black/5 backdrop-blur-2xl">
      <CardHeader className="border-b border-black/5 px-5 py-6 sm:px-8">
        {invitation ? <OrganizationIdentity name={invitation.name} logoUrl={invitation.logoUrl} /> : <div className="wordmark"><span>Movmak</span></div>}
        <div className="mt-5"><p className="eyebrow">Visitor invitation</p><CardTitle className="mt-2 text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">Get your visitor pass</CardTitle><p className="mt-2 text-sm leading-6 text-slate-600">Enter the details Security will confirm at the gate. No account is required.</p></div>
        <div className="mt-5 grid gap-3 rounded-2xl border border-emerald-100 bg-emerald-50/75 p-4 text-sm sm:grid-cols-2">
          <Summary label="Visiting" value={invitation?.hostName ?? "Your resident"} />
          <Summary label="Reason" value={purpose} />
          <Summary label="Companions allowed" value={`Up to ${maxCompanionCount}`} />
          <div className="flex items-center gap-2 text-emerald-800"><ShieldCheck className="size-4" /><span className="font-semibold">Security reviews every entry</span></div>
        </div>
      </CardHeader>
      <form ref={formRef} action={action} onSubmit={(event) => {
        if (confirmedSubmission.current) { confirmedSubmission.current = false; return; }
        event.preventDefault();
        setFormError(null);
        if (!formRef.current?.reportValidity()) return;
        if (phoneLocal.length !== 10) { setFormError("Enter a complete Nigerian phone number."); return; }
        setPhoneConfirmationLocal("");
        setPhoneConfirmationError(null);
        setConfirmOpen(true);
      }}>
        <CardContent className="grid gap-5 px-5 py-6 sm:px-8">
          <input type="hidden" name="token" value={token} />
          <input type="hidden" name="idempotencyKey" value={idempotencyKey ?? "saved-visit"} />
          <input type="hidden" name="phone" value={phone} />
          <input type="hidden" name="phoneConfirmation" value={phoneConfirmation} />
          <input type="hidden" name="companionCount" value={companionCount} />
          {state.error ? <Alert data-action-toast="error" data-toast-message={state.error} className="border-red-200 bg-red-50 text-red-900" variant="destructive"><AlertTitle>Pass not created</AlertTitle><AlertDescription className="text-red-800">{state.error}</AlertDescription></Alert> : null}
          {formError ? <Alert className="border-red-200 bg-red-50 text-red-900" variant="destructive"><AlertTitle>Check your details</AlertTitle><AlertDescription className="text-red-800">{formError}</AlertDescription></Alert> : null}
          <div className="space-y-2"><Label className="font-bold text-slate-800" htmlFor="visitor-name"><UserRound className="mr-2 inline size-4 text-emerald-700" />Full name</Label><Input className="h-12 rounded-xl border-slate-300 bg-white text-base" id="visitor-name" name="fullName" minLength={2} maxLength={160} autoComplete="name" placeholder="Enter your full name" value={fullName} onChange={(event) => setFullName(event.target.value)} required /></div>
          <div className="space-y-2"><Label className="font-bold text-slate-800" htmlFor="visitor-phone"><Phone className="mr-2 inline size-4 text-emerald-700" />Phone number</Label><div className="flex h-12 overflow-hidden rounded-xl border border-slate-300 bg-white focus-within:border-emerald-600 focus-within:ring-3 focus-within:ring-emerald-100"><span className="grid place-items-center border-r border-slate-200 bg-slate-50 px-3 text-sm font-bold text-slate-700">+234</span><input className="min-w-0 flex-1 bg-transparent px-3 text-base text-slate-950 outline-none placeholder:text-slate-400" id="visitor-phone" inputMode="numeric" autoComplete="tel-national" placeholder="801 234 5678" value={phoneLocal} onChange={(event) => { setPhoneLocal(localPhoneDigits(event.target.value)); setFormError(null); }} minLength={10} maxLength={10} required /></div><p className="text-xs text-slate-500">Use the Nigerian number Security can confirm.</p></div>
          <Separator />
          <div className="flex items-start justify-between gap-4"><div><Label className="font-bold text-slate-800"><UsersRound className="mr-2 inline size-4 text-emerald-700" />Companions</Label><p className="mt-1 text-xs leading-5 text-slate-500">Do not include yourself. This organization allows up to {maxCompanionCount}.</p></div><div className="flex shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-1"><Button aria-label="Remove one companion" className="size-9 rounded-lg text-lg" variant="outline" type="button" disabled={companionCount === 0} onClick={() => setCompanionCount((count) => Math.max(0, count - 1))}>−</Button><output className="w-8 text-center text-lg font-black text-slate-950" aria-live="polite">{companionCount}</output><Button aria-label="Add one companion" className="size-9 rounded-lg text-lg" variant="outline" type="button" disabled={companionCount >= maxCompanionCount} onClick={() => setCompanionCount((count) => Math.min(maxCompanionCount, count + 1))}>+</Button></div></div>
        </CardContent>
        <CardFooter className="border-t border-black/5 bg-slate-50/70 p-5 sm:p-6"><Button className="h-12 w-full rounded-xl bg-emerald-700 text-base font-black text-white shadow-lg shadow-emerald-900/10 hover:bg-emerald-800" disabled={pending} type="submit">{pending ? <><LoaderCircle className="animate-spin" />Creating your pass…</> : "Create my visitor pass"}</Button></CardFooter>
      </form>
    </Card>
    <ConfirmDialog
      open={confirmOpen}
      title="Confirm your phone number"
      description={`Re-enter ${phone} before creating the pass for ${fullName.trim() || "this visitor"}. Security may use this number to confirm the visit.`}
      confirmLabel="Create my pass"
      cancelLabel="Check details"
      onClose={() => { setConfirmOpen(false); setPhoneConfirmationError(null); }}
      onConfirm={() => {
        if (phoneConfirmationLocal.length !== 10) {
          setPhoneConfirmationError("Enter the complete 10-digit Nigerian phone number.");
          return;
        }
        if (phoneConfirmationLocal !== phoneLocal) {
          setPhoneConfirmationError("The phone numbers do not match. Check the number and try again.");
          return;
        }
        setPhoneConfirmationError(null);
        setConfirmOpen(false);
        confirmedSubmission.current = true;
        formRef.current?.requestSubmit();
      }}
    >
      <div className="mt-5 space-y-2">
        <Label className="font-bold text-slate-800" htmlFor="visitor-phone-confirmation"><Phone className="mr-2 inline size-4 text-emerald-700" />Enter your phone number again</Label>
        <div className="flex h-12 overflow-hidden rounded-xl border border-slate-300 bg-white focus-within:border-emerald-600 focus-within:ring-3 focus-within:ring-emerald-100">
          <span className="grid place-items-center border-r border-slate-200 bg-slate-50 px-3 text-sm font-bold text-slate-700">+234</span>
          <input
            autoFocus
            aria-invalid={Boolean(phoneConfirmationError)}
            className="min-w-0 flex-1 bg-transparent px-3 text-base text-slate-950 outline-none placeholder:text-slate-400"
            id="visitor-phone-confirmation"
            inputMode="numeric"
            autoComplete="tel-national"
            placeholder="801 234 5678"
            value={phoneConfirmationLocal}
            onChange={(event) => { setPhoneConfirmationLocal(localPhoneDigits(event.target.value)); setPhoneConfirmationError(null); }}
            maxLength={10}
          />
        </div>
        {phoneConfirmationError ? <p className="text-sm font-semibold text-red-700" role="alert">{phoneConfirmationError}</p> : <p className="text-xs text-slate-500">This must match the number entered on the form.</p>}
      </div>
    </ConfirmDialog>
  </>;
}

function OrganizationIdentity({ name, logoUrl }: { name: string; logoUrl: string | null }) {
  return <div className="flex items-center gap-3">{logoUrl ? <Image unoptimized src={logoUrl} alt={`${name} logo`} width={48} height={48} className="size-12 rounded-xl bg-white object-contain" /> : <span aria-hidden="true" className="grid size-12 place-items-center rounded-xl bg-emerald-100 text-lg font-black text-emerald-800">{name.charAt(0)}</span>}<div><p className="text-xs font-bold uppercase tracking-[0.12em] text-emerald-700">Organization</p><p className="text-lg font-black text-slate-950">{name}</p></div></div>;
}

function Summary({ label, value }: { label: string; value: string }) {
  return <div><p className="text-xs font-semibold text-emerald-700">{label}</p><p className="mt-0.5 font-bold text-slate-950">{value}</p></div>;
}
