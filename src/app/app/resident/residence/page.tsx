import { requireActiveMembership } from "@/lib/auth/dal";
import { BackLink } from "@/components/back-link";
import { createClient } from "@/lib/supabase/server";
import type { DatabaseWithPendingOnboarding } from "@/types/pending-database.types";
import { ResidenceDetailsForm } from "@/components/residence-details-form";

export default async function ResidentResidencePage() {
  const context = await requireActiveMembership(["host"]);
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  const { data: profile, error } = await supabase.from("user_profiles").select("resident_status, property_status, occupancy_type, area_zone, house_number, flat_unit, address").eq("user_id", context.user.id).single();
  if (error) throw new Error("Unable to load residence details.");
  return <main className="content-shell"><BackLink className="mb-5" href="/app/resident" label="Back to resident home" /><section className="workspace-page-label"><h1 className="section-heading">Residence details</h1><p className="copy">Your address and occupancy are reviewed separately from your personal contact details.</p></section><ResidenceDetailsForm residentStatus={profile.resident_status} occupancyType={profile.property_status ?? profile.occupancy_type} areaZone={profile.area_zone} houseNumber={profile.house_number} flatUnit={profile.flat_unit} legacyAddress={profile.address} /></main>;
}
