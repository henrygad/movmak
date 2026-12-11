import Link from "next/link";
import { requireActiveMembership } from "@/lib/auth/dal";

const tools = [
  ["Personal details", "Update your name, contact email, verified phone, or profile photo.", "/app/security/profile"],
  ["Visit history", "Search expected, inside and past visits.", "/app/security/visits"],
  ["Resident access", "Verify a temporary resident QR.", "/app/security/resident-access"],
  ["Resident records", "Review restricted resident entry and exit records.", "/app/security/residents"],
  ["Resident vehicles", "Physically verify registered vehicles.", "/app/security/vehicles"],
  ["Resident locations", "Verify household addresses before approval.", "/app/security/locations"],
] as const;

export default async function SecurityMorePage() {
  await requireActiveMembership(["security"]);
  return <main className="content-shell"><section className="card"><p className="eyebrow">Security tools</p><h1 className="title">More</h1><p className="copy">Resident verification, vehicle checks and operational history.</p></section><section className="mt-6 grid gap-4 sm:grid-cols-2">{tools.map(([title, description, href]) => <Link className="card transition hover:-translate-y-0.5 hover:border-emerald-300" href={href} key={href}><h2 className="text-lg font-bold">{title}</h2><p className="mt-2 text-sm leading-6 text-slate-600">{description}</p></Link>)}</section></main>;
}
