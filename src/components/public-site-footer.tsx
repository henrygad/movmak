import Link from "next/link";
import { Mail, Phone } from "lucide-react";
import { MovmakLogo } from "@/components/movmak-logo";
import { MOVMAK_CONTACT_EMAIL, MOVMAK_CONTACT_PHONE, MOVMAK_CONTACT_PHONE_DISPLAY } from "@/lib/public-contact";

export { MOVMAK_CONTACT_EMAIL, MOVMAK_CONTACT_PHONE, MOVMAK_CONTACT_PHONE_DISPLAY } from "@/lib/public-contact";

export function PublicSiteFooter() {
  return (
    <footer className="public-site-footer">
      <div className="public-site-footer-grid">
        <div className="public-footer-brand">
          <Link href="/" aria-label="Movmak home"><MovmakLogo theme="light" size="large" /></Link>
          <p>Simple visitor management for clearer, more accountable entrances.</p>
          <span>Built by Zeerol.</span>
        </div>
        <div className="public-footer-links">
          <div><h2>Product</h2><Link href="/#how-it-works">How it works</Link><Link href="/#roles">Who it is for</Link><Link href="/login">Sign in</Link></div>
          <div><h2>Company</h2><Link href="/about">About Movmak</Link><Link href="/contact">Contact us</Link><Link href="/contact?reason=demo">Request a demo</Link></div>
          <div><h2>Contact</h2><a href={`mailto:${MOVMAK_CONTACT_EMAIL}`}><Mail aria-hidden="true" />{MOVMAK_CONTACT_EMAIL}</a><a href={`tel:${MOVMAK_CONTACT_PHONE}`}><Phone aria-hidden="true" />{MOVMAK_CONTACT_PHONE_DISPLAY}</a></div>
        </div>
      </div>
      <div className="public-footer-bottom">
        <p>© {new Date().getFullYear()} Movmak by Zeerol. All rights reserved.</p>
        <div><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link></div>
      </div>
    </footer>
  );
}
