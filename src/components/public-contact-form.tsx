"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { MOVMAK_CONTACT_EMAIL } from "@/components/public-site-footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function PublicContactForm({ initialReason = "Request a demo" }: { initialReason?: string }) {
  const [openingEmail, setOpeningEmail] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const name = String(data.get("name") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();
    const phone = String(data.get("phone") ?? "").trim();
    const organization = String(data.get("organization") ?? "").trim();
    const location = String(data.get("location") ?? "").trim();
    const reason = String(data.get("reason") ?? "General enquiry").trim();
    const message = String(data.get("message") ?? "").trim();
    const subject = `Movmak enquiry: ${reason}`;
    const body = [`Name: ${name}`, `Email: ${email}`, `Phone: ${phone || "Not provided"}`, `Organization: ${organization || "Not provided"}`, `Location: ${location || "Not provided"}`, "", message].join("\n");
    setOpeningEmail(true);
    window.location.href = `mailto:${MOVMAK_CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  }

  return (
    <form className="public-contact-form" onSubmit={submit}>
      <div className="public-form-heading"><p className="landing-kicker">Tell us what you need</p><h2>Start a conversation</h2><p>Share a few details. Your email app will open with a prepared message that you can review before sending.</p></div>
      <div className="public-form-grid">
        <div><Label htmlFor="contact-name">Full name</Label><Input className="public-form-input" id="contact-name" name="name" autoComplete="name" required /></div>
        <div><Label htmlFor="contact-email">Email address</Label><Input className="public-form-input" id="contact-email" name="email" type="email" autoComplete="email" required /></div>
        <div><Label htmlFor="contact-phone">Phone number <span>(optional)</span></Label><Input className="public-form-input" id="contact-phone" name="phone" type="tel" autoComplete="tel" /></div>
        <div><Label htmlFor="contact-organization">Organization or estate <span>(optional)</span></Label><Input className="public-form-input" id="contact-organization" name="organization" autoComplete="organization" /></div>
        <div><Label htmlFor="contact-location">City and country <span>(optional)</span></Label><Input className="public-form-input" id="contact-location" name="location" autoComplete="address-level2" /></div>
        <div><Label htmlFor="contact-reason">How can we help?</Label><select className="public-form-input" defaultValue={initialReason} id="contact-reason" name="reason" required><option>Request a demo</option><option>Set up an organization</option><option>Partnership or investment</option><option>Product support</option><option>Other enquiry</option></select></div>
        <div className="sm:col-span-2"><Label htmlFor="contact-message">Message</Label><Textarea className="public-form-input min-h-36 resize-y" id="contact-message" name="message" maxLength={2000} required /></div>
      </div>
      <div className="public-form-submit">
        <Button className="h-12 rounded-none bg-emerald-700 px-6 font-bold text-white hover:bg-emerald-800" type="submit">Send message <ArrowRight aria-hidden="true" /></Button>
        {openingEmail ? <p role="status"><CheckCircle2 aria-hidden="true" />Your email app is opening. Review the message, then send it.</p> : <p>We normally respond within one business day.</p>}
      </div>
    </form>
  );
}
