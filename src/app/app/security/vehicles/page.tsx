import { requireActiveMembership } from "@/lib/auth/dal";
import { BackLink } from "@/components/back-link";
import { createClient } from "@/lib/supabase/server";
import type { DatabaseWithPendingOnboarding } from "@/types/pending-database.types";
import { VehicleReviewForm } from "./vehicle-review-form";

export default async function SecurityVehiclesPage() {
  await requireActiveMembership(["security"]);
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  const { data: vehicles, error } = await supabase.rpc("list_resident_vehicle_inventory", { p_status: null });
  if (error) throw new Error("Unable to load resident vehicles.");
  return (
    <main className="content-shell"><BackLink className="mb-5" href="/app/security" label="Back to gate desk" />
      <section className="workspace-page-label">
        <h1 className="section-heading">Resident vehicles</h1>
        <p className="copy">Compare the plate, colour, make, and model with the physical vehicle. Vehicle verification does not grant gate access in V1.</p>
      </section>
      <section className="mt-6 grid gap-4">
        {vehicles.map((vehicle) => (
          <article className="card" key={vehicle.vehicle_id}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><h2 className="text-xl font-bold">{vehicle.plate_display}</h2><p className="mt-1 text-sm text-slate-600">{vehicle.color} {vehicle.make} {vehicle.model} &middot; <span className="capitalize">{vehicle.vehicle_type}</span></p></div>
              <span className={`status-badge ${vehicle.vehicle_status === "verified" ? "status-active" : vehicle.vehicle_status === "pending" ? "status-expected" : vehicle.vehicle_status === "rejected" || vehicle.vehicle_status === "stolen" ? "status-suspended" : "status-left"}`}>{vehicle.vehicle_status}</span>
            </div>
            <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
              <div><dt className="font-semibold text-slate-500">Resident</dt><dd>{vehicle.resident_name}</dd></div>
              <div><dt className="font-semibold text-slate-500">House or unit</dt><dd>{vehicle.resident_address}</dd></div>
              {vehicle.verified_at ? <div><dt className="font-semibold text-slate-500">Verified</dt><dd>{new Date(vehicle.verified_at).toLocaleString("en-NG")} by {vehicle.verified_by_name ?? "Security"}</dd></div> : null}
              {vehicle.review_note ? <div><dt className="font-semibold text-slate-500">Review note</dt><dd>{vehicle.review_note}</dd></div> : null}
            </dl>
            {vehicle.vehicle_status === "pending" ? <VehicleReviewForm vehicleId={vehicle.vehicle_id} plate={vehicle.plate_display} /> : null}
          </article>
        ))}
        {!vehicles.length ? <section className="card"><p className="text-sm text-slate-600">No resident vehicles have been registered.</p></section> : null}
      </section>
    </main>
  );
}
