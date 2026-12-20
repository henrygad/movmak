import Link from "next/link";
import { ArrowRight, CheckCircle2, Eye, ShieldCheck, UsersRound } from "lucide-react";
import { PublicSiteFooter } from "@/components/public-site-footer";
import { PublicSiteHeader } from "@/components/public-site-header";
import { publicPageMetadata } from "@/lib/seo";

export const metadata = publicPageMetadata({
  title: "About Movmak",
  description: "Learn how Movmak helps estates manage visitor invitations, security reviews, and gate records with a simple, accountable workflow.",
  path: "/about",
});

const principles = [
  { icon: UsersRound, title: "Designed for everyday people", text: "A resident should be able to prepare a visitor pass quickly. Security should see the information needed for a decision without digging through screens. Administrators should be able to understand what is happening across their organization." },
  { icon: ShieldCheck, title: "Human decisions remain human", text: "A QR code helps retrieve a visit record; it does not prove legal identity or automatically open a gate. The authorized Security person reviews the details and records the decision." },
  { icon: Eye, title: "Accountability is part of the workflow", text: "Entry, exit, approvals and important corrections should be connected to the person and gate that recorded them, so an organization can understand what happened later." },
];

const capabilities = [
  "Resident visitor invitations through a link, a short code or a resident-created QR pass",
  "Security review, QR scanning, code-verified visitor registration and visitor checkout",
  "Expected, inside and left visit records across configured estate gates",
  "Resident and Security membership workflows with organization approval",
  "Resident household, personal pass and vehicle-registration workflows",
  "Organization notifications, reports, access settings and audit history",
];

export default function AboutPage() {
  return <main className="public-page">
    <PublicSiteHeader />
    <section className="public-page-hero"><p className="landing-kicker">About Movmak · Built by Zeerol</p><h1>Make the entrance easier to run and easier to understand.</h1><p>Movmak is a visitor-management and front-desk operating system for estates and organizations. It brings visitor invitations, gate decisions and entry/exit records into one shared workflow.</p></section>

    <section className="about-story-grid"><article><p className="landing-kicker">The problem we are working on</p><h2>Basic gate questions should have clear answers.</h2><p>Who is expected? Who is inside now? Who has left? Which gate did they use? Who recorded the decision? In many places, the answers are split between paper registers, calls, messages and memory. That makes it harder for residents, Security teams and administrators to stay aligned.</p><p>Movmak is designed to make those everyday movements easier to prepare, record and review. It supports the people responsible for the entrance; it does not replace their judgment or the organization’s procedures.</p></article><aside><span>Our mission</span><blockquote>Make visitor movement simple for people and accountable behind the scenes.</blockquote><p>That principle guides what we build and what we choose to leave out.</p></aside></section>

    <section className="about-principles"><div className="landing-section-intro"><p className="landing-kicker">Our product approach</p><h2>Useful technology, shaped around the real work.</h2><p>Movmak is built for residents, visitors, gate teams and administrators who need different views of the same arrival.</p></div><div className="about-principle-grid">{principles.map(({ icon: Icon, title, text }) => <article key={title}><Icon aria-hidden="true" /><h3>{title}</h3><p>{text}</p></article>)}</div></section>

    <section className="about-founder"><div><p className="landing-kicker">What Movmak does</p><h2>One record from invitation to exit.</h2><p>Different people get focused tools for the part they handle.</p></div><div><ul className="about-capability-list">{capabilities.map((item) => <li key={item}><CheckCircle2 aria-hidden="true" />{item}</li>)}</ul><p className="mt-6">Organizations control membership and access. Residents manage their invitations and household details. Security reviews a pass, chooses the appropriate action and records which gate was used. Administrators can review activity and manage organization settings.</p></div></section>

    <section className="about-story-grid about-goals"><article><p className="landing-kicker">Where we are going</p><h2>A dependable first version, then careful growth.</h2><p>Our goal is to help estates and other organizations move from scattered visitor records to a clear, usable operating process. We want the product to work for people with different devices, technical confidence and access needs, while keeping personal data limited to what the workflow requires.</p><p>We are starting with estates and their residents, visitors, Security personnel and administrators. Business and company occupancy workflows, automatic vehicle access and hardware integrations are future considerations, not current V1 promises.</p></article><aside><span>How we measure progress</span><blockquote>First, make the core visit flow clear, reliable and useful to the people who operate it.</blockquote><p>We do not publish invented adoption numbers or claim security outcomes the software cannot prove.</p></aside></section>

    <section className="about-founder"><div><p className="landing-kicker">Built in Agbara</p><h2>Led by Emeka Henry Orji.</h2></div><div><p>Movmak is being developed by Emeka Henry Orji through Zeerol, a technology business based in Agbara, Ogun State, Nigeria. The product began with a practical question: how can an estate make visitor handling clearer without making the gate process harder for the people using it?</p><p>Movmak has progressed from that idea into a working V1 product with separate administrator, resident and Security experiences, invitation and pass workflows, gate records, organization controls and reporting. The focus now is to validate those workflows with organizations, learn from real use and improve the product carefully.</p><p>Movmak is an early-stage product. Its capabilities will continue to evolve based on operational feedback, security review and the needs of the organizations that choose to use it.</p><ul><li><CheckCircle2 aria-hidden="true" />Designed around the complete visitor journey</li><li><CheckCircle2 aria-hidden="true" />Built with role-based organization access</li><li><CheckCircle2 aria-hidden="true" />Focused on clear actions and attributable records</li></ul></div></section>

    <section className="public-page-cta"><div><p className="landing-kicker">Start a conversation</p><h2>Tell us how your entrance works today.</h2><p>We can show you the product and understand whether it fits your estate or organization.</p></div><Link className="landing-primary-action" href="/contact?reason=demo">Request a demo <ArrowRight aria-hidden="true" className="ml-2 size-4" /></Link></section>
    <PublicSiteFooter />
  </main>;
}
