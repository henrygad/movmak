"use client";

import Image from "next/image";
import type { ReactNode } from "react";
import { useActionState, useEffect, useId, useRef, useState } from "react";
import { Building2, Check, Globe2, ImageIcon, LoaderCircle, MapPin, Phone, Upload, UserRound } from "lucide-react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { PhoneVerificationForm } from "@/components/phone-verification-form";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NIGERIAN_STATES } from "@/lib/organizations/address";
import { normalizeOrganizationWebsite } from "@/lib/organizations/website";
import { createOrganization, type OnboardingState } from "./actions";

const initialState: OnboardingState = { error: null };

export function OnboardingForm({ fullName, verifiedPhone }: { fullName: string | null; verifiedPhone: string | null }) {
  const [state, action, pending] = useActionState(createOrganization, initialState);
  const [confirming, setConfirming] = useState(false);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [logoError, setLogoError] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const confirmedSubmission = useRef(false);
  const logoId = useId();
  useEffect(() => () => { if (logoPreview) URL.revokeObjectURL(logoPreview); }, [logoPreview]);

  function handleLogo(file: File | undefined) {
    setLogoError(null);
    if (logoPreview) URL.revokeObjectURL(logoPreview);
    setLogoPreview(null);
    if (!file) return;
    if (!new Set(["image/png", "image/jpeg", "image/webp"]).has(file.type)) return setLogoError("Choose a PNG, JPEG or WebP image.");
    if (file.size >= 2 * 1024 * 1024) return setLogoError("Choose an image smaller than 2 MB.");
    setLogoPreview(URL.createObjectURL(file));
  }

  return <>
    <form ref={formRef} action={action} className="mt-8 space-y-6" onSubmit={(event) => {
      const websiteInput = formRef.current?.elements.namedItem("website");
      if (websiteInput instanceof HTMLInputElement && !normalizeOrganizationWebsite(websiteInput.value)) {
        event.preventDefault(); confirmedSubmission.current = false;
        websiteInput.setCustomValidity("Enter a valid website such as example.com or www.example.com.");
        websiteInput.reportValidity(); return;
      }
      if (confirmedSubmission.current) { confirmedSubmission.current = false; return; }
      event.preventDefault(); setConfirming(true);
    }}>
      <SectionCard icon={<UserRound />} title="Administrator details" description="Tell us who is responsible for this Movmak workspace.">
        <div className="grid gap-5 sm:grid-cols-2"><Field id="firstName" label="First name"><Input className="h-12" id="firstName" name="firstName" defaultValue={fullName?.split(" ")[0] ?? ""} minLength={2} maxLength={80} autoComplete="given-name" required /></Field><Field id="lastName" label="Last name"><Input className="h-12" id="lastName" name="lastName" defaultValue={fullName?.split(" ").slice(1).join(" ") ?? ""} minLength={2} maxLength={80} autoComplete="family-name" required /></Field></div>
      </SectionCard>

      <SectionCard icon={<Building2 />} title="Organization identity" description="This name and website help people recognize the correct organization.">
        <div className="grid gap-5 lg:grid-cols-2"><Field id="name" label="Organization name"><Input className="h-12" id="name" name="name" minLength={2} maxLength={160} placeholder="Palm Grove Estate" autoComplete="organization" required /></Field><Field id="website" label="Official website or domain" help="Enter a domain such as example.com. HTTPS is added automatically."><div className="relative"><Globe2 className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-slate-400" /><Input className="h-12 pl-11" id="website" name="website" placeholder="example.com" inputMode="url" maxLength={2048} autoCapitalize="none" autoComplete="url" autoCorrect="off" spellCheck={false} onInput={(event) => event.currentTarget.setCustomValidity("")} required /></div></Field></div>
      </SectionCard>

      <SectionCard icon={<MapPin />} title="Physical address" description="Enter the real location where residents and Security operate.">
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2"><Field id="street" label="Street, building or estate address" help="Include the house number, street, building or estate name."><Input className="h-12" id="street" name="street" minLength={3} maxLength={160} placeholder="12 Admiralty Way" autoComplete="address-line1" required /></Field></div>
          <div className="sm:col-span-2"><Field id="landmark" label="Landmark or additional directions" optional help="Add a nearby landmark only when it helps Security locate the property."><Input className="h-12" id="landmark" name="landmark" maxLength={120} placeholder="Near the second roundabout" autoComplete="address-line2" /></Field></div>
          <Field id="area" label="Area, district or estate"><Input className="h-12" id="area" name="area" minLength={2} maxLength={100} placeholder="Lekki Phase 1" autoComplete="address-level3" required /></Field>
          <Field id="city" label="City or town"><Input className="h-12" id="city" name="city" minLength={2} maxLength={100} placeholder="Lagos" autoComplete="address-level2" required /></Field>
          <Field id="state" label="State"><select className="h-12 w-full rounded-lg border border-input bg-transparent px-3 text-sm outline-none transition focus:border-ring focus:ring-3 focus:ring-ring/20" id="state" name="state" autoComplete="address-level1" defaultValue="" required><option value="" disabled>Choose state</option>{NIGERIAN_STATES.map((stateName) => <option key={stateName}>{stateName}</option>)}</select></Field>
          <Field id="postalCode" label="Postal code" optional help="Nigerian postal codes contain six digits."><Input className="h-12" id="postalCode" name="postalCode" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} placeholder="106104" autoComplete="postal-code" /></Field>
          <div className="sm:col-span-2"><Label className="mb-2.5 text-sm font-semibold" htmlFor="country">Country</Label><div id="country" className="flex h-12 items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 text-sm font-medium text-slate-700"><Check className="size-4 text-emerald-700" />Nigeria</div></div>
        </div>
      </SectionCard>

      <SectionCard icon={<ImageIcon />} title="Organization logo" description="Optional now. You can replace it later from Organization Settings.">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center"><div className="grid size-24 shrink-0 place-items-center overflow-hidden rounded-2xl border border-dashed border-emerald-300 bg-emerald-50">{logoPreview ? <Image unoptimized alt="Organization logo preview" className="size-full object-contain p-2" height={96} src={logoPreview} width={96} /> : <Building2 className="size-8 text-emerald-700" />}</div><div className="min-w-0 flex-1"><Input className="sr-only" id={logoId} name="logo" type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => handleLogo(event.target.files?.[0])} /><Label className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 font-semibold shadow-sm transition hover:border-emerald-500 hover:bg-emerald-50" htmlFor={logoId}><Upload className="size-4" />Choose logo</Label><p className="mt-2 text-xs leading-5 text-slate-500">PNG, JPEG or WebP. Maximum 2 MB. Square images work best.</p>{logoError ? <p className="mt-2 text-xs font-medium text-red-700" role="alert">{logoError}</p> : null}</div></div>
      </SectionCard>

      <SectionCard icon={<Phone />} title="Administrator contact phone" description="This is contact information only. Continue signing in with email or Google."><PhoneVerificationForm verifiedPhone={verifiedPhone} /></SectionCard>
      {state.error ? <Alert className="border-red-200 bg-red-50 text-red-950" variant="destructive"><AlertTitle>Organization not created</AlertTitle><AlertDescription>{state.error}</AlertDescription></Alert> : null}
      <div className="flex flex-col items-stretch justify-between gap-4 rounded-2xl border border-emerald-900/10 bg-emerald-950 p-5 text-white shadow-xl sm:flex-row sm:items-center"><div><p className="font-semibold">Create your Movmak workspace</p><p className="mt-1 text-sm text-emerald-100/70">You will become the first administrator and approve future members.</p></div><Button className="h-12 min-w-52 bg-emerald-300 font-bold text-emerald-950 hover:bg-emerald-200" disabled={pending || !verifiedPhone || Boolean(logoError)} size="lg" type="submit">{pending ? <><LoaderCircle className="animate-spin" />Creating organization…</> : verifiedPhone ? "Create organization" : "Verify phone to continue"}</Button></div>
    </form>
    <ConfirmDialog open={confirming} title="Create this organization?" description="You will become the first administrator and be responsible for approving organization members." confirmLabel="Create organization" onClose={() => setConfirming(false)} onConfirm={() => { setConfirming(false); confirmedSubmission.current = true; formRef.current?.requestSubmit(); }} />
  </>;
}

function Field({ id, label, optional, help, children }: { id: string; label: string; optional?: boolean; help?: string; children: ReactNode }) {
  return <div className="min-w-0 space-y-2.5"><Label className="text-sm font-semibold" htmlFor={id}>{label}{optional ? <span className="font-normal text-slate-400">Optional</span> : null}</Label>{children}{help ? <p className="text-xs leading-5 text-slate-500">{help}</p> : null}</div>;
}

function SectionCard({ icon, title, description, children }: { icon: ReactNode; title: string; description: string; children: ReactNode }) {
  return <Card className="border-slate-200 bg-white shadow-sm"><CardHeader className="border-b border-slate-100 pb-5"><CardTitle className="flex items-center gap-2 text-lg"><span className="text-emerald-700 [&>svg]:size-5">{icon}</span>{title}</CardTitle><CardDescription>{description}</CardDescription></CardHeader><CardContent className="pt-1">{children}</CardContent></Card>;
}
