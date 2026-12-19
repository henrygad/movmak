import { requireActiveMembership } from "@/lib/auth/dal";
import { BackLink } from "@/components/back-link";
import { createClient } from "@/lib/supabase/server";
import type { DatabaseWithPendingOnboarding } from "@/types/pending-database.types";
import { changeResidentVehicleStatus } from "./actions";
import { VehicleForm } from "./vehicle-form";

export default async function ResidentVehiclesPage() {
  await requireActiveMembership(["host"]);
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  const { data: vehicles, error } = await supabase.rpc("list_my_resident_vehicles");
  if (error) throw new Error("Unable to load your vehicles.");
  return (
    <main className="content-shell"><BackLink className="mb-5" href="/app/resident" label="Back to resident home" />
      <section className="workspace-page-label">
        <h1 className="section-heading">Your vehicles</h1>
        <p className="copy">Register vehicles used by you. Security verifies each vehicle physically. Vehicles do not grant automatic gate access in V1.</p>
      </section>
      <VehicleForm />
      <section className="mt-6 grid gap-4">
        {vehicles.map((vehicle) => (
          <article className="card" key={vehicle.vehicle_id}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><h2 className="text-xl font-bold">{vehicle.plate_display}</h2><p className="mt-1 text-sm text-slate-600">{vehicle.color} {vehicle.make} {vehicle.model} &middot; <span className="capitalize">{vehicle.vehicle_type}</span></p></div>
              <span className={`status-badge ${vehicle.vehicle_status === "verified" ? "status-active" : vehicle.vehicle_status === "pending" ? "status-expected" : vehicle.vehicle_status === "rejected" || vehicle.vehicle_status === "stolen" ? "status-suspended" : "status-left"}`}>{vehicle.vehicle_status}</span>
            </div>
            {vehicle.review_note ? <p className="mt-4 text-sm text-slate-600">Security note: {vehicle.review_note}</p> : null}
            <details className="mt-4">
              <summary className="link-button cursor-pointer">Edit vehicle</summary>
              <VehicleForm vehicle={vehicle} />
            </details>
            {!["inactive", "sold", "stolen"].includes(vehicle.vehicle_status) ? (
              <form action={changeResidentVehicleStatus} className="mt-4 flex flex-wrap items-end gap-3">
                <input type="hidden" name="vehicleId" value={vehicle.vehicle_id} />
                <label className="text-sm font-semibold">Remove from active use<select className="field min-w-40 font-normal" name="status" defaultValue="inactive"><option value="inactive">No longer used</option><option value="sold">Sold</option><option value="stolen">Stolen</option></select></label>
                <button className="button-secondary">Update status</button>
              </form>
            ) : null}
          </article>
        ))}
        {!vehicles.length ? <section className="card"><p className="text-sm text-slate-600">No vehicles registered yet.</p></section> : null}
      </section>
    </main>
  );
}
