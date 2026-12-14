"use client";

import Image from "next/image";
import { useActionState, useEffect, useId, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, ExternalLink, Globe2, ImageIcon, LoaderCircle, MapPin, Save, Upload } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { NIGERIAN_STATES } from "@/lib/organizations/address";
import { updateOrganizationSettings } from "./actions";

const MAX_LOGO_BYTES = 2 * 1024 * 1024;
const LOGO_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

export function OrganizationSettingsForm({ organizationName, logoUrl, website, address }: {
  organizationName: string;
  logoUrl: string | null;
  website: string | null;
  address: { country: string; state: string; lga: string; street: string; additional: string };
}) {
  const [state, action, pending] = useActionState(updateOrganizationSettings, { error: null, message: null });
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [logoName, setLogoName] = useState<string | null>(null);
  const [logoError, setLogoError] = useState<string | null>(null);
  const logoInput = useRef<HTMLInputElement>(null);
  const logoId = useId();

  useEffect(() => () => { if (logoPreview) URL.revokeObjectURL(logoPreview); }, [logoPreview]);
  function chooseLogo(file: File | undefined) {
    setLogoError(null);
    setLogoName(null);
    if (logoPreview) URL.revokeObjectURL(logoPreview);
    setLogoPreview(null);
    if (!file) return;
    if (!LOGO_TYPES.has(file.type)) {
      setLogoError("Choose a PNG, JPEG, or WebP image.");
      if (logoInput.current) logoInput.current.value = "";
      return;
    }
    if (file.size >= MAX_LOGO_BYTES) {
      setLogoError("Choose an image smaller than 2 MB.");
      if (logoInput.current) logoInput.current.value = "";
      return;
    }
    setLogoName(`${file.name} · ${(file.size / 1024).toFixed(0)} KB`);
    setLogoPreview(URL.createObjectURL(file));
  }

  const displayLogo = logoPreview ?? logoUrl;
  const websiteHost = website ? (() => { try { return new URL(website).hostname; } catch { return website; } })() : null;

  return <form action={action} className="mt-6 space-y-6" encType="multipart/form-data">
    <div className="grid min-w-0 gap-6 xl:grid-cols-[minmax(280px,0.75fr)_minmax(0,1.25fr)]">
      <Card className="border-white/15 bg-white/[0.055] text-white ring-white/10 backdrop-blur-xl">
        <CardHeader className="border-b border-white/10 pb-5">
          <CardTitle className="flex items-center gap-2 text-lg font-semibold"><ImageIcon className="size-5 text-emerald-300" />Organization logo</CardTitle>
          <CardDescription className="leading-6 text-emerald-50/65">Shown during onboarding, invitations and security operations.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5 pt-1">
          <div className="flex flex-col items-center rounded-2xl border border-dashed border-emerald-200/30 bg-black/10 px-5 py-7 text-center">
            <div className="grid size-28 place-items-center overflow-hidden rounded-2xl border border-white/15 bg-white/[0.07] shadow-[0_18px_45px_rgba(0,0,0,0.2)]">
              {displayLogo ? <Image unoptimized alt={`${organizationName} logo preview`} className="size-full object-contain p-2" height={112} src={displayLogo} width={112} /> : <span className="text-4xl font-black text-emerald-200">{organizationName.charAt(0).toUpperCase()}</span>}
            </div>
            <p className="mt-4 max-w-64 text-sm font-medium text-white">Use a clear square logo</p>
            <p className="mt-1 max-w-64 text-xs leading-5 text-emerald-50/60">PNG, JPEG or WebP. Transparent backgrounds work best. Maximum 2 MB.</p>
            <Input ref={logoInput} className="sr-only" id={logoId} name="logo" type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => chooseLogo(event.target.files?.[0])} />
            <Label className="mt-5 inline-flex h-10 cursor-pointer items-center gap-2 rounded-xl border border-emerald-200/30 bg-emerald-300/10 px-4 text-sm font-semibold text-emerald-100 transition hover:border-emerald-200/60 hover:bg-emerald-300/20 focus-within:ring-2 focus-within:ring-emerald-300" htmlFor={logoId}><Upload className="size-4" />{logoUrl ? "Replace logo" : "Upload logo"}</Label>
            {logoName ? <p className="mt-3 max-w-full truncate text-xs text-emerald-200" role="status">{logoName}</p> : null}
            {logoError ? <p className="mt-3 text-xs font-medium text-red-300" role="alert">{logoError}</p> : null}
          </div>
        </CardContent>
      </Card>

      <Card className="border-white/15 bg-white/[0.055] text-white ring-white/10 backdrop-blur-xl">
        <CardHeader className="border-b border-white/10 pb-5">
          <CardTitle className="text-lg font-semibold">Organization profile</CardTitle>
          <CardDescription className="leading-6 text-emerald-50/65">Keep these details accurate. Residents see your identity when joining.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6 pt-1">
          <div className="space-y-2.5">
            <Label className="text-sm font-semibold text-emerald-50" htmlFor="organizationName">Organization name</Label>
            <Input className="h-11 border-white/20 bg-black/15 px-4 text-white placeholder:text-emerald-50/35 focus-visible:border-emerald-300 focus-visible:ring-emerald-300/20" id="organizationName" name="organizationName" defaultValue={organizationName} minLength={2} maxLength={160} required />
            <p className="text-xs leading-5 text-emerald-50/55">This name appears everywhere your organization is shown in Movmak.</p>
          </div>
          <Separator className="bg-white/10" />
          <div className="space-y-4">
            <div><p className="flex items-center gap-2 text-sm font-semibold text-emerald-50"><MapPin className="size-4 text-emerald-300" />Physical address</p><p className="mt-1 text-xs leading-5 text-emerald-50/55">Required before residents can apply. Use the exact operating location.</p></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <AddressField id="country" label="Country"><select className="h-11 w-full rounded-lg border border-white/20 bg-black/15 px-3 text-sm text-white outline-none transition focus:border-emerald-300 focus:ring-3 focus:ring-emerald-300/20" id="country" name="country" defaultValue={address.country} required><option className="bg-emerald-950" value="Nigeria">Nigeria</option></select></AddressField>
              <AddressField id="state" label="State"><select className="h-11 w-full rounded-lg border border-white/20 bg-black/15 px-3 text-sm text-white outline-none transition focus:border-emerald-300 focus:ring-3 focus:ring-emerald-300/20" id="state" name="state" defaultValue={address.state} required><option className="bg-emerald-950" value="" disabled>Choose state</option>{NIGERIAN_STATES.map((stateName) => <option className="bg-emerald-950" key={stateName}>{stateName}</option>)}</select></AddressField>
              <AddressField id="lga" label="Local Government Area (LGA)"><Input className="h-11 border-white/20 bg-black/15 px-4 text-white placeholder:text-emerald-50/35 focus-visible:border-emerald-300 focus-visible:ring-emerald-300/20" id="lga" name="lga" defaultValue={address.lga} minLength={2} maxLength={100} placeholder="Eti-Osa" required /></AddressField>
              <AddressField id="street" label="Street address"><Input className="h-11 border-white/20 bg-black/15 px-4 text-white placeholder:text-emerald-50/35 focus-visible:border-emerald-300 focus-visible:ring-emerald-300/20" id="street" name="street" defaultValue={address.street} minLength={3} maxLength={160} placeholder="12 Admiralty Way" required /></AddressField>
              <div className="sm:col-span-2"><AddressField id="additional" label="Additional address" optional><Input className="h-11 border-white/20 bg-black/15 px-4 text-white placeholder:text-emerald-50/35 focus-visible:border-emerald-300 focus-visible:ring-emerald-300/20" id="additional" name="additional" defaultValue={address.additional} maxLength={160} placeholder="Estate, building, floor, unit or landmark" /></AddressField></div>
            </div>
          </div>
          <Separator className="bg-white/10" />
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label className="text-sm font-semibold text-emerald-50" htmlFor="website"><Globe2 className="mr-2 inline size-4 text-emerald-300" />Official website or domain</Label>
              {website ? <a className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300 hover:text-emerald-200 hover:underline" href={website} rel="noreferrer" target="_blank">{websiteHost}<ExternalLink className="size-3" /></a> : null}
            </div>
            <div className="relative">
              <Globe2 aria-hidden="true" className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-emerald-200/60" />
              <Input className="h-12 border-white/20 bg-black/15 pr-4 pl-11 text-base text-white placeholder:text-emerald-50/35 focus-visible:border-emerald-300 focus-visible:ring-emerald-300/20" id="website" name="website" defaultValue={website ?? ""} placeholder="example.com" inputMode="url" autoComplete="url" spellCheck={false} required />
            </div>
            <p className="text-xs leading-5 text-emerald-50/55">Enter a domain such as <strong className="font-semibold text-emerald-100">example.com</strong>. Movmak securely adds HTTPS when omitted.</p>
          </div>
        </CardContent>
      </Card>
    </div>

    {state.error ? <Alert data-action-toast="error" data-toast-message={state.error} className="border-red-300/35 bg-red-950/35 text-red-100" variant="destructive"><AlertCircle /><AlertTitle>Settings not saved</AlertTitle><AlertDescription className="text-red-100/80">{state.error}</AlertDescription></Alert> : null}
    {state.message ? <Alert data-action-toast="success" data-toast-message={state.message} className="border-emerald-300/35 bg-emerald-950/35 text-emerald-100"><CheckCircle2 /><AlertTitle>Changes saved</AlertTitle><AlertDescription className="text-emerald-100/80">{state.message}</AlertDescription></Alert> : null}

    <div className="flex flex-col gap-4 rounded-2xl border border-white/15 bg-[#073d30]/90 p-4 shadow-[0_18px_45px_rgba(0,0,0,0.16)] backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between sm:p-5">
      <div><p className="font-semibold text-white">Ready to update your organization?</p><p className="mt-1 text-xs leading-5 text-emerald-50/60">Changes appear across authorized Movmak screens after saving.</p></div>
      <Button className="h-11 min-w-40 rounded-xl bg-emerald-300 px-5 font-bold text-emerald-950 shadow-lg shadow-black/15 hover:bg-emerald-200" disabled={pending || Boolean(logoError)} size="lg" type="submit">{pending ? <><LoaderCircle className="animate-spin" />Saving changes…</> : <><Save />Save changes</>}</Button>
    </div>
  </form>;
}

function AddressField({ id, label, optional, children }: { id: string; label: string; optional?: boolean; children: React.ReactNode }) {
  return <div className="min-w-0 space-y-2"><Label className="text-xs font-semibold text-emerald-50" htmlFor={id}>{label}{optional ? <span className="font-normal text-emerald-50/45">Optional</span> : null}</Label>{children}</div>;
}
