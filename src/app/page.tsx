import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpenCheck, Eye, FileClock, ShieldCheck } from "lucide-react";
import { LandingJourneyExplorer } from "@/components/landing-journey-explorer";
import { LandingRoleExplorer } from "@/components/landing-role-explorer";
import { PublicSiteFooter } from "@/components/public-site-footer";
import { PublicSiteHeader } from "@/components/public-site-header";
import { WebsiteStructuredData } from "@/components/website-structured-data";
import { publicPageMetadata } from "@/lib/seo";

export const metadata = publicPageMetadata({
  title: "Estate visitor management software | Movmak",
  description: "Manage estate visitor invitations, QR passes, gate decisions, and entry and exit records with Movmak visitor management software.",
  path: "/",
});

const problems = [
  { icon: BookOpenCheck, title: "Stop searching paper registers", copy: "Find expected, inside and completed visits without turning through pages of handwriting." },
  { icon: Eye, title: "Know what is happening now", copy: "See who is expected, who entered and who has left, with the responsible gate and user attached." },
  { icon: FileClock, title: "Keep decisions accountable", copy: "Important approvals, denials and corrections remain recorded instead of disappearing into verbal updates." },
];

const questions = [
  ["Does a QR automatically open the gate?", "No. A QR brings up the visit. Security reviews the details and manually records the gate decision."],
  ["Must visitors install an app?", "No. Invited visitors can register in a normal browser and present the resulting QR at the gate."],
  ["What if someone has no smartphone?", "The visitor gives Security the resident’s current four-digit code. Security verifies the code before entering the visitor’s name, phone number and companions or recording entry."],
  ["Can one organization use several gates?", "Yes. Authorized administrators can configure multiple gates so entry and exit records show where an action happened."],
];

export default function Home() {
  return (
    <main className="landing-page">
      <PublicSiteHeader />
      <WebsiteStructuredData />

      <section className="landing-hero">
        <div className="landing-hero-copy landing-rise">
          <p className="landing-kicker">Visitor management for real entrances</p>
          <h1>Every arrival, clearly accounted for.</h1>
          <p className="landing-lede">Movmak connects residents, visitors, Security and administrators—from invitation to exit—without turning the gate into a complicated technology project.</p>
          <div className="landing-actions">
            <Link className="landing-primary-action" href="/contact?reason=demo">Request a demo <ArrowRight aria-hidden="true" className="ml-2 size-4" /></Link>
            <a className="landing-text-action" href="#how-it-works">Follow a visit from start to finish <span aria-hidden="true">↓</span></a>
          </div>
          <div className="landing-practical-note"><p>Built around how visits really happen</p><ul><li>Invited visitors</li><li>Code-verified arrivals</li><li>Multiple gates</li><li>No-smartphone fallback</li></ul></div>
        </div>

        <figure className="landing-hero-image landing-float">
          <div className="landing-hero-image-frame">
            <Image
              alt="A visitor presents a QR pass to Security at an estate gate while a resident follows the visit on her phone."
              className="landing-hero-photo"
              fill
              preload
              sizes="(max-width: 900px) 100vw, 48vw"
              src="/images/movmak-estate-hero.png"
            />
            <figcaption className="landing-hero-image-note">
              <ShieldCheck aria-hidden="true" className="size-5 shrink-0 text-emerald-800" />
              <span><strong>Every pass gets a human review.</strong><small>Security confirms before recording entry.</small></span>
            </figcaption>
          </div>
        </figure>
      </section>

      <section className="landing-proof-strip" aria-label="Product capabilities"><span>Visitor invitations</span><span>Manual gate decisions</span><span>Live inside list</span><span>Auditable records</span></section>

      <section className="landing-interactive-story" id="how-it-works">
        <div className="landing-section-intro"><p className="landing-kicker">See the whole journey</p><h2>One visit. Four clear moments.</h2><p>Select each stage to see how Movmak keeps people informed without removing human control from the gate.</p></div>
        <LandingJourneyExplorer />
      </section>

      <section className="landing-problem-section">
        <div className="landing-section-intro"><p className="landing-kicker">From uncertainty to a shared record</p><h2>The gate should not depend on guesswork.</h2><p>Movmak gives each authorized person the right view of the same visit.</p></div>
        <div className="landing-problem-grid">{problems.map(({ icon: Icon, title, copy }) => <article key={title}><Icon aria-hidden="true" /><h3>{title}</h3><p>{copy}</p></article>)}</div>
      </section>

      <section className="landing-roles" id="roles">
        <div className="landing-section-intro"><p className="landing-kicker">One system, focused experiences</p><h2>Simple for each person who uses it.</h2><p>Explore what Movmak looks like from every side of the entrance.</p></div>
        <LandingRoleExplorer />
      </section>

      <section className="landing-accountability" id="accountability">
        <div><p className="landing-kicker">Simple for people. Strict behind the scenes.</p><h2>Technology supports the gate. It does not replace judgment.</h2></div>
        <ul><li><span>01</span>A scan opens a review; Security chooses the next action.</li><li><span>02</span>Organization and role controls limit who can see or change records.</li><li><span>03</span>Check-in, checkout, denials and approved corrections remain attributable.</li><li><span>04</span>QR credentials are opaque and do not display personal details.</li></ul>
      </section>

      <section className="landing-faq">
        <div className="landing-section-intro"><p className="landing-kicker">Straight answers</p><h2>What teams usually ask first.</h2></div>
        <div className="landing-faq-list">{questions.map(([question, answer]) => <details key={question}><summary>{question}<span aria-hidden="true">+</span></summary><p>{answer}</p></details>)}</div>
      </section>

      <section className="landing-final-cta"><p className="landing-kicker">Start with one entrance</p><h2>See how Movmak can fit your organization.</h2><p>We will walk through your current gate process and show you the parts Movmak can simplify.</p><div><Link className="landing-primary-action" href="/contact?reason=demo">Request a demo <ArrowRight aria-hidden="true" className="ml-2 size-4" /></Link><Link className="landing-text-action" href="/about">Read our story</Link></div></section>

      <PublicSiteFooter />
    </main>
  );
}
