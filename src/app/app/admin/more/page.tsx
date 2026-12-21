import Link from "next/link";
import { requireActiveMembership } from "@/lib/auth/dal";

const tools = [
  ["Join links", "Create organization links and review pending members.", "/app/admin/invitations"],
  ["Printable reports", "Filter and print visitor records.", "/app/admin/reports"],
  ["Security reports", "Review concerns submitted by residents.", "/app/admin/security-reports"],
  ["Audit history", "See important actions and who performed them.", "/app/admin/audit"],
  ["Resident access", "Manage gates and restricted movement records.", "/app/admin/resident-access"],
  ["Vehicles", "Review the resident vehicle inventory.", "/app/admin/vehicles"],
  ["Restrictions", "Manage reviewed access warnings.", "/app/admin/restrictions"],
  ["Organization settings", "Update organization identity and operating details.", "/app/admin/settings"],
] as const;

export default async function AdminMorePage() {
  await requireActiveMembership(["admin"]);
  return <main className="content-shell"><section className="workspace-page-label"><h1 className="section-heading">More</h1><p className="copy">Reports, accountability and organization controls.</p></section><section className="mt-6 grid gap-4 sm:grid-cols-2">{tools.map(([title, description, href]) => <Link className="card transition hover:-translate-y-0.5 hover:border-emerald-300" href={href} key={href}><h2 className="text-lg font-bold">{title}</h2><p className="mt-2 text-sm leading-6 text-slate-600">{description}</p></Link>)}</section></main>;
}
