"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { AlertCircle, ArrowRight, CheckCircle2 } from "lucide-react";
import { sendContactMessage, type ContactFormState } from "@/app/contact/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

const initialState: ContactFormState = { status: "idle", message: "" };

function SubmitButton() {
  const { pending } = useFormStatus();
  return <Button className="h-12 rounded-none bg-emerald-700 px-6 font-bold text-white hover:bg-emerald-800" disabled={pending} type="submit">{pending ? "Sending…" : "Send message"}<ArrowRight aria-hidden="true" /></Button>;
}

export function PublicContactForm({ initialReason = "Request a demo" }: { initialReason?: string }) {
  const [state, action] = useActionState(sendContactMessage, initialState);

  return (
    <form action={action} className="public-contact-form">
      <div className="public-form-heading"><p className="landing-kicker">Tell us what you need</p><h2>Start a conversation</h2><p>Your message goes to the Movmak team. We normally respond within one business day.</p></div>
      <div aria-hidden="true" className="pointer-events-none absolute -left-[10000px] h-px w-px overflow-hidden"><Label htmlFor="contact-website">Leave this field empty</Label><Input autoComplete="off" id="contact-website" name="website" tabIndex={-1} /></div>
      <div className="public-form-grid">
        <div><Label htmlFor="contact-name">Full name</Label><Input className="public-form-input" id="contact-name" maxLength={120} name="name" autoComplete="name" required /></div>
        <div><Label htmlFor="contact-email">Email address</Label><Input className="public-form-input" id="contact-email" maxLength={254} name="email" type="email" autoComplete="email" required /></div>
        <div><Label htmlFor="contact-phone">Phone number <span>(optional)</span></Label><Input className="public-form-input" id="contact-phone" maxLength={40} name="phone" type="tel" autoComplete="tel" /></div>
        <div><Label htmlFor="contact-organization">Organization or estate <span>(optional)</span></Label><Input className="public-form-input" id="contact-organization" maxLength={160} name="organization" autoComplete="organization" /></div>
        <div><Label htmlFor="contact-location">City and country <span>(optional)</span></Label><Input className="public-form-input" id="contact-location" maxLength={120} name="location" autoComplete="address-level2" /></div>
        <div><Label htmlFor="contact-reason">How can we help?</Label><select className="public-form-input" defaultValue={initialReason} id="contact-reason" name="reason" required><option>Request a demo</option><option>Set up an organization</option><option>Partnership or investment</option><option>Product support</option><option>Other enquiry</option></select></div>
        <div className="sm:col-span-2"><Label htmlFor="contact-message">Message</Label><Textarea className="public-form-input min-h-36 resize-y" id="contact-message" maxLength={2000} minLength={10} name="message" required /></div>
      </div>
      {state.status !== "idle" ? <p aria-live="polite" className={`mt-5 flex items-start gap-2 rounded-lg border p-3 text-sm ${state.status === "success" ? "border-emerald-300 bg-emerald-50 text-emerald-900" : "border-red-300 bg-red-50 text-red-900"}`} role="status">{state.status === "success" ? <CheckCircle2 aria-hidden="true" className="mt-0.5 size-4 shrink-0" /> : <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />}{state.message}</p> : null}
      <div className="public-form-submit"><SubmitButton /><p>Never include passwords, OTPs, invitation links or QR pass values.</p></div>
    </form>
  );
}
