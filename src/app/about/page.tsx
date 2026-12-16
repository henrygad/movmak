import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Eye, ShieldCheck, UsersRound } from "lucide-react";
import { PublicSiteFooter } from "@/components/public-site-footer";
import { PublicSiteHeader } from "@/components/public-site-header";

export const metadata: Metadata = {
  title: "About",
  description: "Learn why Movmak is building simpler, more accountable visitor management for estates and organizations.",
};

export default function AboutPage() {
  return (
    <main className="public-page">
      <PublicSiteHeader />
      <section className="public-page-hero"><p className="landing-kicker">About Movmak</p><h1>Built for the moments that happen at a real gate.</h1><p>Movmak is a visitor-management and front-desk operating system by Zeerol. It helps organizations replace unclear, disconnected gate processes with a simple shared record.</p></section>
      <section className="about-story-grid">
        <article><p className="landing-kicker">Why we started</p><h2>A visitor register should answer basic questions quickly.</h2><p>Who is expected? Who is inside? Who has left? Who approved the action? Paper registers and scattered phone calls make those answers harder than they should be.</p><p>Movmak brings the invitation, gate decision, entry and exit together while keeping the final physical-access decision with Security.</p></article>
        <aside><span>Our mission</span><blockquote>Make visitor movement simple for people and accountable behind the scenes.</blockquote><p>That principle guides every screen and workflow we build.</p></aside>
      </section>
      <section className="about-principles"><div className="landing-section-intro"><p className="landing-kicker">How we build</p><h2>Practical principles, not technology for its own sake.</h2></div><div className="about-principle-grid"><article><UsersRound /><h3>Easy to understand</h3><p>Residents, visitors and gate teams should know what to do without training manuals.</p></article><article><ShieldCheck /><h3>Human decisions remain human</h3><p>Movmak supports Security judgment. It does not pretend a QR proves identity or safety.</p></article><article><Eye /><h3>Clear accountability</h3><p>Important actions should show who acted, when it happened and where it occurred.</p></article></div></section>
      <section className="about-founder"><div><p className="landing-kicker">Built by Zeerol</p><h2>Led by Emeka Henry Orji.</h2></div><div><p>Movmak began from a practical observation: many communities want better visitor records, but the available process is often either too manual or too complicated.</p><p>The product is being built from Lagos with a wider goal—to create a visitor experience that can serve organizations wherever clear entrance operations matter.</p><ul><li><CheckCircle2 />Focused on a useful, dependable first version</li><li><CheckCircle2 />Designed around feedback from real operators and users</li><li><CheckCircle2 />Built to grow without making the everyday flow harder</li></ul></div></section>
      <section className="public-page-cta"><div><p className="landing-kicker">Talk to us</p><h2>Have an estate or organization in mind?</h2><p>Tell us how your entrance works today. We would like to understand it.</p></div><Link className="landing-primary-action" href="/contact">Contact Movmak <ArrowRight aria-hidden="true" className="ml-2 size-4" /></Link></section>
      <PublicSiteFooter />
    </main>
  );
}
