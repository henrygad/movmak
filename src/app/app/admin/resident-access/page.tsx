import { ResidentAccessRecords } from "@/components/resident-access-records";
import { requireActiveMembership } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import type { DatabaseWithPendingOnboarding } from "@/types/pending-database.types";
import { GateForm } from "./gate-form";

export default async function AdminResidentAccessPage() {
  const context = await requireActiveMembership(["admin"]);
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  const [inventoryResult, historyResult, vehicleResult, gateResult] = await Promise.all([
    supabase.rpc("list_resident_access_inventory"),
    supabase.rpc("list_resident_access_history", { p_limit: 250 }),
    supabase.rpc("list_resident_vehicle_inventory", { p_status: null }),
    supabase.rpc("list_organization_gates"),
  ]);
  if (inventoryResult.error || historyResult.error || vehicleResult.error || gateResult.error) {
    throw new Error("Unable to load resident access administration.");
  }
  return (
    <main className="content-shell">
      <section className="card">
        <p className="eyebrow">Administrator only</p>
        <h1 className="title">Resident access</h1>
        <p className="copy">Manage gate locations and review restricted resident movement and vehicle records. Residents cannot access this inventory.</p>
      </section>
      <section className="card mt-6">
        <p className="eyebrow">Gate configuration</p>
        <h2 className="section-heading mt-2">Organization gates</h2>
        <p className="copy">Every resident movement records the gate used. At least one gate must remain active.</p>
        <div className="mt-5 grid gap-3">{gateResult.data.map((gate) => <GateForm gate={gate} key={gate.gate_id} />)}</div>
        <GateForm />
      </section>
      <ResidentAccessRecords inventory={inventoryResult.data} history={historyResult.data} timezone={context.organization.timezone} />
      <section className="card mt-6">
        <p className="eyebrow">Vehicle inventory</p>
        <h2 className="section-heading mt-2">Resident vehicles</h2>
        <div className="mt-5 grid gap-3">
          {vehicleResult.data.map((vehicle) => (
            <article className="rounded-xl border border-slate-200 p-4" key={vehicle.vehicle_id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div><h3 className="font-bold">{vehicle.plate_display}</h3><p className="mt-1 text-sm text-slate-600">{vehicle.color} {vehicle.make} {vehicle.model} &middot; {vehicle.resident_name} &middot; {vehicle.resident_address}</p></div>
                <span className={`status-badge ${vehicle.vehicle_status === "verified" ? "status-active" : vehicle.vehicle_status === "pending" ? "status-expected" : vehicle.vehicle_status === "rejected" || vehicle.vehicle_status === "stolen" ? "status-suspended" : "status-left"}`}>{vehicle.vehicle_status}</span>
              </div>
              {vehicle.verified_at ? <p className="mt-3 text-xs text-slate-500">Verified {new Date(vehicle.verified_at).toLocaleString("en-NG", { timeZone: context.organization.timezone })} by {vehicle.verified_by_name ?? "Security"}</p> : null}
            </article>
          ))}
          {!vehicleResult.data.length ? <p className="text-sm text-slate-600">No resident vehicles have been registered.</p> : null}
        </div>
      </section>
    </main>
  );
}
