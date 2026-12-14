"use client";

import Image from "next/image";
import { useActionState, useEffect, useRef, useState } from "react";
import { Camera, Upload, UserRound } from "lucide-react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { updateMemberProfile, type MemberProfileState } from "@/app/app/member-profile-actions";
import { PhoneVerificationForm } from "@/components/phone-verification-form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const initial: MemberProfileState = { error: null, message: null };

export function MemberProfileForm({ role, contactEmail, fullName, phone, verifiedPhone = null, profilePhotoUrl = null }: {
  role: "host" | "security";
  contactEmail: string | null;
  fullName: string | null;
  phone: string | null;
  verifiedPhone?: string | null;
  profilePhotoUrl?: string | null;
}) {
  const [state, action, pending] = useActionState(updateMemberProfile, initial);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const confirmed = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);

  return <><form ref={formRef} action={action} className="card mt-6" onSubmit={(event) => {
    if (confirmed.current) { confirmed.current = false; return; }
    event.preventDefault();
    if (!formRef.current?.reportValidity()) return;
    setConfirmOpen(true);
  }}>
    <p className="eyebrow">Personal details</p>
    <h2 className="section-heading mt-2">Your contact information</h2>
    <p className="copy">Changing your name, email, or verified phone does not require Security or administrator approval.</p>
    {state.error ? <p className="alert-error mt-5" role="alert">{state.error}</p> : null}
    {state.message ? <p className="alert-success mt-5" role="status">{state.message}</p> : null}
    <div className="mt-5 grid gap-4 sm:grid-cols-2">
      <label className="text-sm font-semibold">Full name<input className="field font-normal" name="fullName" defaultValue={fullName ?? ""} minLength={2} maxLength={160} autoComplete="name" required /></label>
      <label className="text-sm font-semibold">Contact email <span className="font-normal text-slate-500">(optional)</span><input className="field font-normal" name="contactEmail" type="email" defaultValue={contactEmail ?? ""} maxLength={320} autoComplete="email" /><span className="mt-2 block text-xs font-normal text-slate-500">For contact only. You will continue signing in with your phone.</span></label>
      {role === "security" ? <SecurityPhotoField currentUrl={profilePhotoUrl ?? null} fullName={fullName} /> : null}
      <div className="sm:col-span-2"><PhoneVerificationForm verifiedPhone={verifiedPhone} />{!verifiedPhone && phone ? <p className="mt-2 text-xs text-amber-800">Legacy profile number: {phone}. Verify it to replace this number.</p> : null}</div>
    </div>
    <button className="button-primary mt-6" disabled={pending}>{pending ? "Saving…" : "Save personal details"}</button>
  </form><ConfirmDialog open={confirmOpen} title="Save personal details?" description="Your name and contact email will be updated. These changes will not pause your account. Phone changes are saved separately after OTP verification." confirmLabel="Save details" onClose={() => setConfirmOpen(false)} onConfirm={() => { setConfirmOpen(false); confirmed.current = true; formRef.current?.requestSubmit(); }} /></>;
}

function SecurityPhotoField({ currentUrl, fullName }: { currentUrl: string | null; fullName: string | null }) {
  const [previewUrl, setPreviewUrl] = useState(currentUrl);
  const [fileName, setFileName] = useState<string | null>(null);
  const objectUrl = useRef<string | null>(null);

  useEffect(() => () => { if (objectUrl.current) URL.revokeObjectURL(objectUrl.current); }, []);

  return <div className="sm:col-span-2">
    <Label className="mb-2" htmlFor="security-profile-photo">Profile photo <span className="font-normal text-slate-500">(optional and private)</span></Label>
    <div className="grid gap-4 rounded-2xl border border-dashed border-emerald-800/25 bg-emerald-50/50 p-4 sm:grid-cols-[auto_1fr] sm:items-center">
      <div className="relative flex size-24 items-center justify-center overflow-hidden rounded-2xl border border-white bg-white text-emerald-800 shadow-md">
        {previewUrl ? <Image unoptimized src={previewUrl} alt="Security profile preview" fill className="object-cover" sizes="96px" /> : <UserRound className="size-10" />}
        <span className="absolute right-1.5 bottom-1.5 flex size-7 items-center justify-center rounded-full bg-emerald-700 text-white shadow"><Camera className="size-4" /></span>
      </div>
      <div>
        <p className="font-semibold text-slate-900">Use a clear personal photo</p>
        <p className="mt-1 max-w-xl text-sm leading-6 text-slate-600">Visible only to authorized administrators and Security. PNG, JPEG or WebP under 2 MB.</p>
        <Input className="sr-only" id="security-profile-photo" name="profilePhoto" type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => {
          const file = event.target.files?.[0];
          if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
          objectUrl.current = file ? URL.createObjectURL(file) : null;
          setPreviewUrl(objectUrl.current ?? currentUrl);
          setFileName(file?.name ?? null);
        }} />
        <div className="mt-3 flex flex-wrap items-center gap-3"><Label className="inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-xl border border-emerald-800/20 bg-white px-4 py-2 text-sm font-bold text-emerald-800 shadow-sm hover:bg-emerald-50" htmlFor="security-profile-photo"><Upload className="size-4" />{previewUrl ? "Choose another photo" : "Choose photo"}</Label><span className="max-w-60 truncate text-xs text-slate-500">{fileName ?? (currentUrl ? `${fullName ?? "Security"} profile photo` : "No photo selected")}</span></div>
      </div>
    </div>
  </div>;
}
