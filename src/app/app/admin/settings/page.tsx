import Link from "next/link";
import { Building2, Contact, LogOut, SlidersHorizontal } from "lucide-react";

const sections = [
  { href: "/app/admin/settings/organization", title: "Organization", copy: "Change the organization name, address, website and logo.", icon: Building2 },
  { href: "/app/admin/settings/contact", title: "Contact details", copy: "Manage the administrator contact email and phone number.", icon: Contact },
  { href: "/app/admin/settings/policies", title: "Organization policies", copy: "Set visitor purposes, companion limits, retention and gate instructions.", icon: SlidersHorizontal },
  { href: "/app/admin/settings/account", title: "Account", copy: "Review the signed-in account or securely sign out.", icon: LogOut },
];

export default function SettingsPage() {
  return <main className="content-shell"><section className="admin-page-heading"><div><p className="eyebrow">Workspace administration</p><h1 className="title">Settings</h1><p className="copy">Choose the part of Movmak you want to manage.</p></div></section><section className="mt-6 grid gap-4 md:grid-cols-2">{sections.map((section) => <Link className="admin-glass-panel group p-6 transition hover:-translate-y-0.5 hover:border-emerald-300/50" href={section.href} key={section.title}><section.icon className="size-6 text-emerald-300" /><h2 className="mt-5 text-lg font-bold text-white">{section.title}</h2><p className="mt-2 text-sm leading-6 text-emerald-50/65">{section.copy}</p><span className="mt-5 inline-block text-sm font-semibold text-emerald-300 group-hover:text-emerald-200">Open settings →</span></Link>)}</section></main>;
}
