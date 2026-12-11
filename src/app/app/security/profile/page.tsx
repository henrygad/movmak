import { requireActiveMembership } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import type { DatabaseWithPendingOnboarding } from "@/types/pending-database.types";
import { MemberProfileForm } from "@/components/member-profile-form";

export default async function SecurityProfilePage() {
  const context = await requireActiveMembership(["security"]);
  const supabase = await createClient<DatabaseWithPendingOnboarding>();
  const { data: profile, error } = await supabase.from("user_profiles").select("full_name, contact_email, phone, verified_phone_e164").eq("user_id", context.user.id).single();
  if (error) throw new Error("Unable to load personal details.");
  return <main className="content-shell"><section className="card"><p className="eyebrow">Security profile</p><h1 className="title">Personal details</h1><p className="copy">Update your contact information. Phone changes still require OTP verification.</p></section><MemberProfileForm role="security" contactEmail={profile.contact_email} fullName={profile.full_name} phone={profile.phone} verifiedPhone={profile.verified_phone_e164} /></main>;
}
