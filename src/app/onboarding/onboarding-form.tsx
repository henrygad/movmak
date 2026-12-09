"use client";

import { useActionState, useRef, useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { createOrganization, type OnboardingState } from "./actions";
import { PhoneVerificationForm } from "@/components/phone-verification-form";
import { normalizeOrganizationWebsite } from "@/lib/organizations/website";

const initialState: OnboardingState = { error: null };

export function OnboardingForm({ fullName, verifiedPhone }: { fullName: string | null; verifiedPhone: string | null }) {
  const [state, action, pending] = useActionState(createOrganization, initialState);
  const [confirming, setConfirming] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const confirmedSubmission = useRef(false);

  return (
    <>
      <form
        ref={formRef}
        action={action}
        className="mt-8 space-y-5"
        encType="multipart/form-data"
        onSubmit={(event) => {
          const websiteInput = formRef.current?.elements.namedItem("website");
          if (websiteInput instanceof HTMLInputElement && !normalizeOrganizationWebsite(websiteInput.value)) {
            event.preventDefault();
            confirmedSubmission.current = false;
            websiteInput.setCustomValidity("Enter a valid website such as example.com or www.example.com.");
            websiteInput.reportValidity();
            return;
          }
          if (confirmedSubmission.current) {
            confirmedSubmission.current = false;
            return;
          }
          event.preventDefault();
          setConfirming(true);
        }}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium text-slate-800">First name<input className="field" name="firstName" defaultValue={fullName?.split(" ")[0] ?? ""} minLength={2} maxLength={80} autoComplete="given-name" required /></label>
          <label className="text-sm font-medium text-slate-800">Last name<input className="field" name="lastName" defaultValue={fullName?.split(" ").slice(1).join(" ") ?? ""} minLength={2} maxLength={80} autoComplete="family-name" required /></label>
        </div>
        <div>
          <label className="text-sm font-medium text-slate-800" htmlFor="physicalAddress">Physical address</label>
          <textarea className="field min-h-24" id="physicalAddress" name="physicalAddress" minLength={5} maxLength={500} autoComplete="street-address" required />
          <p className="mt-2 text-xs text-slate-500">The location residents and security belong to. An administrator can correct it later.</p>
        </div>
        <div>
          <label className="text-sm font-medium text-slate-800" htmlFor="name">Organization name</label>
          <input className="field" id="name" name="name" minLength={2} maxLength={160} required />
        </div>
        <div>
          <label className="text-sm font-medium text-slate-800" htmlFor="website">Organization URL</label>
          <input
            aria-describedby="website-help"
            autoCapitalize="none"
            autoComplete="url"
            autoCorrect="off"
            className="field"
            id="website"
            inputMode="url"
            maxLength={2048}
            name="website"
            onInput={(event) => event.currentTarget.setCustomValidity("")}
            placeholder="example.com"
            spellCheck={false}
            title="Enter a website such as example.com or www.example.com"
            type="text"
            required
          />
          <p className="mt-2 text-xs text-slate-500" id="website-help">Enter the organization&apos;s official website, such as example.com.</p>
        </div>
        <div>
          <label className="text-sm font-medium text-slate-800" htmlFor="logo">Organization logo <span className="font-normal text-slate-500">(optional)</span></label>
          <input className="field file:mr-4 file:rounded-lg file:border-0 file:bg-emerald-100 file:px-3 file:py-2 file:font-semibold file:text-emerald-900" id="logo" name="logo" type="file" accept="image/png,image/jpeg,image/webp" />
          <p className="mt-2 text-xs text-slate-500">PNG, JPEG, or WebP. Must be smaller than 2 MB.</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4"><p className="text-sm font-bold text-slate-800">Administrator contact phone</p><p className="mt-1 text-xs text-slate-500">This phone is for contact and verification only. Continue signing in with email or Google.</p><PhoneVerificationForm verifiedPhone={verifiedPhone} /></div>
        {state.error ? <p className="alert-error" role="alert">{state.error}</p> : null}
        <button className="button-primary w-full" disabled={pending || !verifiedPhone} type="submit">{pending ? "Creating organization…" : verifiedPhone ? "Create organization" : "Verify phone to continue"}</button>
      </form>
      <ConfirmDialog
        open={confirming}
        title="Create this organization?"
        description="You will become the first administrator and be responsible for approving organization members."
        confirmLabel="Create organization"
        onClose={() => setConfirming(false)}
        onConfirm={() => {
          setConfirming(false);
          confirmedSubmission.current = true;
          formRef.current?.requestSubmit();
        }}
      />
    </>
  );
}
