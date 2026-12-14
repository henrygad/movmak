import { randomUUID } from "node:crypto";
import { requireActiveMembership } from "@/lib/auth/dal";
import { emptyHostCredentialState, readCurrentHostCredentials } from "@/lib/host/current-credentials";
import { createClient } from "@/lib/supabase/server";
import type { DatabaseWithPendingOnboarding } from "@/types/pending-database.types";
import { CreateVisitorPassForm } from "./create-visitor-pass-form";
import { VisitorPassHub } from "./visitor-pass-hub";

export default async function ResidentVisitorsPage() {
  const context = await requireActiveMembership(["host"]);
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  const serverSecret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const credentialPromise = serverSecret
    ? readCurrentHostCredentials({ userId: context.user.id, membershipId: context.membership.id, organizationId: context.organization.id }, serverSecret)
      .then((value) => value ?? emptyHostCredentialState)
      .catch(() => ({ ...emptyHostCredentialState, error: "Your current pass could not be checked. Please retry." }))
    : { ...emptyHostCredentialState, error: "Pass generation is not configured." };
  const [{ data: profile }, { data: membership }, { data: policyData }, initialState] = await Promise.all([
    supabase.from("user_profiles").select("full_name, verified_phone_e164, property_status, area_zone, house_number").eq("user_id", context.user.id).maybeSingle(),
    supabase.from("organization_memberships").select("location_verified_at").eq("id", context.membership.id).maybeSingle(),
    supabase.rpc("get_organization_policies"),
    credentialPromise,
  ]);
  const ready = Boolean(profile?.full_name && profile.verified_phone_e164 && profile.property_status && profile.area_zone && profile.house_number && membership?.location_verified_at);
  const policy = policyData?.[0];

  return <main className="content-shell">
    <section className="card"><p className="eyebrow">Resident visitors</p><h1 className="title">Visitor passes</h1><p className="copy">Choose how you want to prepare a pass for your visitor.</p></section>
    {ready ? <section className="mt-6"><VisitorPassHub initialState={initialState} allowedPurposes={policy?.allowed_visitor_purposes ?? []} maxAllowedCompanions={policy?.max_visitor_companions ?? 9} createPassForm={<CreateVisitorPassForm idempotencyKey={randomUUID()} allowedPurposes={policy?.allowed_visitor_purposes ?? []} maxAllowedCompanions={policy?.max_visitor_companions ?? 9} />} /></section> : <section className="card mt-6"><p className="eyebrow">Visitor passes locked</p><h2 className="section-heading mt-2">Location verification required</h2><p className="copy">Complete your personal and residence details, then ask Security to verify your location. Visitor passes unlock after approval.</p></section>}
  </main>;
}
