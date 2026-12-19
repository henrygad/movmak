import { requireActiveMembership } from "@/lib/auth/dal";
import { BackLink } from "@/components/back-link";
import { createClient } from "@/lib/supabase/server";
import type { DatabaseWithPendingOnboarding } from "@/types/pending-database.types";
import { MemberProfileForm } from "@/components/member-profile-form";

export default async function ResidentProfilePage() {
  const context = await requireActiveMembership(["host"]);
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  const { data: profile, error } = await supabase.from("user_profiles").select("full_name, contact_email, phone, verified_phone_e164").eq("user_id", context.user.id).single();
  if (error) throw new Error("Unable to load personal details.");
  return <main className="content-shell"><BackLink className="mb-5" href="/app/resident" label="Back to resident home" /><section className="workspace-page-label"><h1 className="section-heading">Personal details</h1><p className="copy">These details are separate from your approved residence. Updating them will not pause your account.</p></section><MemberProfileForm role="host" contactEmail={profile.contact_email} fullName={profile.full_name} phone={profile.phone} verifiedPhone={profile.verified_phone_e164} /></main>;
}
