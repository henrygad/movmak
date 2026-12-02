import Link from "next/link";
import { requireActiveMembership } from "@/lib/auth/dal";

export default async function ResidentMorePage() {
  await requireActiveMembership(["host"]);
  return <main className="content-shell"><section className="card"><p className="eyebrow">Resident tools</p><h1 className="title">More</h1><p className="copy">Manage vehicles and contact your estate about a security concern.</p></section><section className="mt-6 grid gap-4 sm:grid-cols-2"><Link className="card transition hover:-translate-y-0.5 hover:border-emerald-300" href="/app/resident/vehicles"><h2 className="text-lg font-bold">Vehicles</h2><p className="mt-2 text-sm leading-6 text-slate-600">Register and review your household vehicles.</p></Link><Link className="card transition hover:-translate-y-0.5 hover:border-emerald-300" href="/app/resident/reports"><h2 className="text-lg font-bold">Security reports</h2><p className="mt-2 text-sm leading-6 text-slate-600">Send a concern to your organization administrators.</p></Link></section></main>;
}
