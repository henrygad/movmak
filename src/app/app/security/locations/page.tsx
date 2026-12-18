import { BackLink } from "@/components/back-link";
import { requireActiveMembership } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import type { DatabaseWithPendingOnboarding } from "@/types/pending-database.types";
import { LocationVerificationForm } from "./location-verification-form";

export default async function HostLocationsPage() {
  await requireActiveMembership(["security"]);
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  const { data: requests, error } = await supabase.rpc("list_pending_host_location_verifications");
  if (error) throw new Error("Unable to load resident location requests.");

  return <main className="content-shell">
    <section className="workspace-page-label">
      <h1 className="section-heading">Verify resident locations</h1>
      <p className="copy">Confirm each new or changed address in person. Correct inaccurate details before selecting Location Verify. Changed profiles still require administrator reapproval afterward.</p>
    </section>
    <section className="mt-6 grid gap-5">
      {requests.map((request) => <article className="card" key={`${request.verification_target_type}:${request.verification_target_id}`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><h2 className="text-xl font-bold text-slate-950">{request.full_name ?? "Resident applicant"}</h2><p className="mt-1 text-sm text-slate-600">{request.phone ?? "Phone not provided"}</p><p className="text-sm text-slate-600">{request.contact_email ?? "Email not provided"}</p></div>
          <span className={`status-badge ${request.location_verified_at ? "status-active" : "status-expected"}`}>{request.location_verified_at ? "Verified" : "Needs verification"}</span>
        </div>
        {request.location_verified_at ? <p className="alert-success mt-5">Verified by {request.location_verified_by_name ?? "security"}.</p> : <LocationVerificationForm targetId={request.verification_target_id} targetType={request.verification_target_type} occupancyType={request.property_status ?? request.occupancy_type} areaZone={request.area_zone} houseNumber={request.house_number} flatUnit={request.flat_unit} />}
      </article>)}
      {!requests.length ? <div className="card text-center"><h2 className="text-xl font-bold">No resident locations are waiting</h2><p className="copy mx-auto">New resident requests will appear here before administrator approval.</p></div> : null}
    </section>
    <div className="mt-6"><BackLink href="/app/security" label="Back to gate desk" /></div>
  </main>;
}
