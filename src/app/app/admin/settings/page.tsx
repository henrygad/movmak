import Link from "next/link";
import { ArrowUpRight, Building2, Contact, LogOut, SlidersHorizontal } from "lucide-react";

const sections = [
  { href: "/app/admin/settings/organization", title: "Organization", copy: "Update the organization name, address, website and logo.", icon: Building2 },
  { href: "/app/admin/settings/contact", title: "Contact details", copy: "Manage public administrator contact email and phone details.", icon: Contact },
  { href: "/app/admin/settings/policies", title: "Policies", copy: "Set visitor purposes, companion limits, retention and gate instructions.", icon: SlidersHorizontal },
  { href: "/app/admin/settings/account", title: "Account", copy: "Review the signed-in administrator account or sign out.", icon: LogOut },
];

export default function SettingsPage() {
  return <main className="content-shell">
    <section className="workspace-page-label">
      <div><h1 className="section-heading">Settings</h1><p className="copy">Manage your organization, contact information, operating rules and account.</p></div>
    </section>
    <section className="mt-6 grid gap-4 sm:grid-cols-2" aria-label="Settings sections">
      {sections.map((section) => <Link className="admin-glass-panel group flex min-h-48 flex-col p-5 transition hover:-translate-y-0.5 hover:border-emerald-700/25 sm:p-6" href={section.href} key={section.title}>
        <span className="grid size-11 place-items-center rounded-xl bg-emerald-700/10 text-emerald-800"><section.icon aria-hidden="true" className="size-5" /></span>
        <h2 className="mt-4 text-lg font-bold text-slate-900">{section.title}</h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">{section.copy}</p>
        <span className="mt-auto flex items-center gap-2 pt-5 text-sm font-semibold text-emerald-800">Open section <ArrowUpRight aria-hidden="true" className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" /></span>
      </Link>)}
    </section>
  </main>;
}
