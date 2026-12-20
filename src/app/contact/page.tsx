import { Clock3, Mail, MapPin, Phone } from "lucide-react";
import { PublicContactForm } from "@/components/public-contact-form";
import { MOVMAK_CONTACT_EMAIL, MOVMAK_CONTACT_PHONE, MOVMAK_CONTACT_PHONE_DISPLAY, PublicSiteFooter } from "@/components/public-site-footer";
import { PublicSiteHeader } from "@/components/public-site-header";
import { publicPageMetadata } from "@/lib/seo";

export const metadata = publicPageMetadata({
  title: "Contact Movmak",
  description: "Contact Movmak to request a visitor management demo, ask a product question, or discuss your estate or organization's needs.",
  path: "/contact",
});

export default async function ContactPage({ searchParams }: { searchParams: Promise<{ reason?: string | string[] }> }) {
  const params = await searchParams;
  const initialReason = params.reason === "demo" ? "Request a demo" : "Other enquiry";
  return (
    <main className="public-page">
      <PublicSiteHeader />
      <section className="public-page-hero public-contact-hero"><p className="landing-kicker">Contact Movmak</p><h1>Let us understand your entrance.</h1><p>Request a demonstration, ask a product question or tell us what your estate or organization needs.</p></section>
      <section className="public-contact-layout">
        <div className="public-contact-details">
          <div><Mail aria-hidden="true" /><span><small>Email</small><a href={`mailto:${MOVMAK_CONTACT_EMAIL}`}>{MOVMAK_CONTACT_EMAIL}</a></span></div>
          <div><Phone aria-hidden="true" /><span><small>Phone</small><a href={`tel:${MOVMAK_CONTACT_PHONE}`}>{MOVMAK_CONTACT_PHONE_DISPLAY}</a></span></div>
          <div><MapPin aria-hidden="true" /><span><small>Address</small><b>25, Road 808, Area 8, OPIC Estate, Agbara, Ogun State, Nigeria</b></span></div>
          <div><Clock3 aria-hidden="true" /><span><small>Response time</small><b>Within one business day</b></span></div>
          <p>For account-specific support, do not include OTPs, passwords, invitation secrets or QR values in your message.</p>
        </div>
        <PublicContactForm initialReason={initialReason} />
      </section>
      <PublicSiteFooter />
    </main>
  );
}
