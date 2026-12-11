import { AppIcon } from "@/components/app-icon";
import { requireActiveMembership } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import type { DatabaseWithPendingOnboarding } from "@/types/pending-database.types";

export default async function AdminVehiclesPage() {
  const context = await requireActiveMembership(["admin"]);
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  const { data: vehicles, error } = await supabase.rpc("list_resident_vehicle_inventory", { p_status: null });
  if (error) throw new Error("Unable to load resident vehicles.");
  const counts = vehicles.reduce((total, vehicle) => {
    total[vehicle.vehicle_status] = (total[vehicle.vehicle_status] ?? 0) + 1;
    return total;
  }, {} as Record<string, number>);
  return <main className="content-shell">
    <section className="admin-page-heading"><div><p className="eyebrow">Resident records</p><h1 className="title">Vehicles</h1><p className="copy">A separate view of resident vehicles and their physical verification status.</p></div><div className="admin-heading-icon"><AppIcon name="vehicles" size={28} /></div></section>
    <section className="admin-mini-metrics" aria-label="Vehicle totals">
      {["pending", "verified", "inactive", "stolen"].map((status) => <div className="admin-mini-metric" key={status}><span>{status}</span><strong>{counts[status] ?? 0}</strong></div>)}
    </section>
    <section className="card mt-6"><div className="flex items-center justify-between gap-4"><div><p className="eyebrow">Vehicle inventory</p><h2 className="section-heading mt-2">All registered vehicles</h2></div><span className="status-badge status-active">{vehicles.length} total</span></div>
      <div className="mt-5 grid gap-3">{vehicles.map((vehicle) => <article className="admin-record" key={vehicle.vehicle_id}><div className="admin-record-icon"><AppIcon name="vehicles" size={22} /></div><div className="min-w-0 flex-1"><h3 className="font-bold">{vehicle.plate_display}</h3><p className="mt-1 text-sm text-slate-600">{vehicle.color} {vehicle.make} {vehicle.model} &middot; {vehicle.resident_name}</p><p className="mt-1 text-xs text-slate-500">{vehicle.resident_address}</p>{vehicle.verified_at ? <p className="mt-2 text-xs text-slate-500">Verified {new Date(vehicle.verified_at).toLocaleString("en-NG", { timeZone: context.organization.timezone })} by {vehicle.verified_by_name ?? "Security"}</p> : null}</div><span className={`status-badge ${vehicle.vehicle_status === "verified" ? "status-active" : vehicle.vehicle_status === "pending" ? "status-expected" : vehicle.vehicle_status === "rejected" || vehicle.vehicle_status === "stolen" ? "status-suspended" : "status-left"}`}>{vehicle.vehicle_status}</span></article>)}{!vehicles.length ? <div className="admin-empty"><AppIcon name="vehicles" size={28} /><p>No resident vehicles have been registered.</p></div> : null}</div>
    </section>
  </main>;
}
