import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { MovmakLogo } from "@/components/movmak-logo";

export function PublicSiteHeader() {
  return (
    <header className="public-site-header">
      <div className="public-site-header-inner">
        <Link href="/" aria-label="Movmak home">
          <MovmakLogo size="medium" />
        </Link>
        <nav className="public-site-nav" aria-label="Main navigation">
          <Link href="/#how-it-works">How it works</Link>
          <Link href="/#roles">For every role</Link>
          <Link href="/about">About</Link>
          <Link href="/contact">Contact</Link>
        </nav>
        <div className="public-site-actions">
          <Link className="public-sign-in" href="/login">Sign in</Link>
          <Link className="public-demo-link" href="/contact?reason=demo">
            Request a demo <ArrowRight aria-hidden="true" />
          </Link>
        </div>
      </div>
    </header>
  );
}
