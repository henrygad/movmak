import Link from "next/link";
import { Download, FileWarning, Footprints, Users, Car } from "lucide-react";
import { loadAdminVisits } from "@/lib/admin/visits";
import { PrintButton } from "./print-button";
import { createClient } from "@/lib/supabase/server";
import type { DatabaseWithPendingOnboarding } from "@/types/pending-database.types";

type Params = { status?: string; from?: string; to?: string; gate?: string; officer?: string; query?: string };

export default async function ReportsPage({ searchParams }: { searchParams: Promise<Params> }) {
  const filters = await searchParams;
  const { context, visits } = await loadAdminVisits(filters);
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  const [{ data: gates }, { data: security }] = await Promise.all([
    supabase.rpc("list_organization_gates"),
    supabase.from("organization_memberships").select("id, user_id").eq("organization_id", context.organization.id).eq("role", "security"),
  ]);
  const securityUserIds = (security ?? []).map((item) => item.user_id);
  const { data: profiles } = securityUserIds.length ? await supabase.from("user_profiles").select("user_id, full_name").in("user_id", securityUserIds) : { data: [] };
  const profileNames = new Map((profiles ?? []).map((item) => [item.user_id, item.full_name]));
  const officers = (security ?? []).map((item) => ({ id: item.id, name: profileNames.get(item.user_id) ?? "Security account" }));
  const people = visits.reduce((total, visit) => total + visit.group_size, 0);
  const format = (value: string | null) => value
    ? new Intl.DateTimeFormat("en-NG", { dateStyle: "medium", timeStyle: "short", timeZone: context.organization.timezone }).format(new Date(value))
    : "—";

  const exportParams = new URLSearchParams(Object.entries(filters).filter((entry): entry is [string, string] => Boolean(entry[1])));
  return (
    <main className="content-shell print:max-w-none print:p-0">
      <section className="mb-6 grid gap-3 md:grid-cols-4 print:hidden"><Link className="admin-glass-panel p-4 text-white" href="/app/admin/reports?status=inside"><Users className="size-5 text-emerald-300" /><strong className="mt-3 block">Currently inside</strong></Link><Link className="admin-glass-panel p-4 text-white" href="/app/admin/resident-access"><Footprints className="size-5 text-emerald-300" /><strong className="mt-3 block">Resident movements</strong></Link><Link className="admin-glass-panel p-4 text-white" href="/app/admin/vehicles"><Car className="size-5 text-emerald-300" /><strong className="mt-3 block">Vehicle verification</strong></Link><Link className="admin-glass-panel p-4 text-white" href="/app/admin/security-reports"><FileWarning className="size-5 text-emerald-300" /><strong className="mt-3 block">Security reports</strong></Link></section>
      <section className="card print:border-0 print:p-0 print:shadow-none">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div><p className="eyebrow">Printable visitor report</p><h1 className="title">{context.organization.name}</h1><p className="copy">{visits.length} visits · {people} people · Generated {format(new Date().toISOString())}</p></div>
          <div className="flex gap-2 print:hidden"><Link className="button-secondary" href={`/app/admin/reports/export?${exportParams.toString()}`}><Download className="size-4" />CSV</Link><PrintButton /></div>
        </div>
        <form className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4 print:hidden">
          <label className="text-sm font-semibold">Search<input className="field font-normal" name="query" defaultValue={filters.query ?? ""} placeholder="Visitor, resident, Visit ID" /></label>
          <label className="text-sm font-semibold">Status<select className="field font-normal" name="status" defaultValue={filters.status ?? ""}><option value="">All</option><option value="expected">Expected</option><option value="inside">Inside</option><option value="left">Left</option></select></label>
          <label className="text-sm font-semibold">Gate<select className="field font-normal" name="gate" defaultValue={filters.gate ?? ""}><option value="">All gates</option>{(gates ?? []).map((gate) => <option key={gate.gate_id} value={gate.gate_id}>{gate.gate_name}</option>)}</select></label>
          <label className="text-sm font-semibold">Security officer<select className="field font-normal" name="officer" defaultValue={filters.officer ?? ""}><option value="">All officers</option>{officers.map((officer) => <option key={officer.id} value={officer.id}>{officer.name}</option>)}</select></label>
          <label className="text-sm font-semibold">From<input className="field font-normal" type="date" name="from" defaultValue={filters.from} /></label>
          <label className="text-sm font-semibold">To<input className="field font-normal" type="date" name="to" defaultValue={filters.to} /></label>
          <button className="button-secondary self-end">Update report</button><Link className="button-secondary self-end text-center" href="/app/admin/reports">Clear</Link>
        </form>
        <div className="mt-8 overflow-x-auto">
          <table className="w-full min-w-4xl text-left text-xs">
            <thead><tr className="border-b-2 border-slate-900"><th className="p-2">Visit</th><th className="p-2">Visitor / phone</th><th className="p-2">Resident</th><th className="p-2">Purpose</th><th className="p-2">People</th><th className="p-2">Status</th><th className="p-2">Entry</th><th className="p-2">Exit</th></tr></thead>
            <tbody>{visits.map((visit) => <tr className="border-b border-slate-300" key={visit.id}><td className="p-2">{visit.visit_reference}</td><td className="p-2">{visit.visitorName}<br />{visit.visitorPhone ?? "N/A"}</td><td className="p-2">{visit.hostName}</td><td className="p-2">{visit.purpose}</td><td className="p-2">{visit.group_size}</td><td className="p-2 uppercase">{visit.status}</td><td className="p-2">{visit.checkInGateName ?? "Not recorded"}<br />{format(visit.checked_in_at)}<br />{visit.checkedInByName ?? ""}</td><td className="p-2">{visit.checkOutGateName ?? "Not recorded"}<br />{format(visit.checked_out_at)}<br />{visit.checkedOutByName ?? ""}</td></tr>)}</tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
